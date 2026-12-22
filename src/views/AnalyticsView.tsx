import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  addDays,
  formatMinutesAsHours,
  parseISODate,
  toISODate,
} from '../utils/dates';

type DateRange = 'today' | 'week' | 'month' | 'quarter' | 'year';

const RANGE_OPTIONS: { id: DateRange; label: string; days: number }[] = [
  { id: 'today', label: 'Today', days: 1 },
  { id: 'week', label: 'This Week', days: 7 },
  { id: 'month', label: 'This Month', days: 30 },
  { id: 'quarter', label: 'Last 3 Months', days: 90 },
  { id: 'year', label: 'This Year', days: 365 },
];

export const AnalyticsView: React.FC = () => {
  const { dataset, resolvedTheme } = useWorkspace();
  const [range, setRange] = useState<DateRange>('week');

  const today = toISODate();
  const daysSpan = RANGE_OPTIONS.find((r) => r.id === range)?.days ?? 7;
  const startDate = addDays(today, -(daysSpan - 1));

  const analytics = useMemo(() => {
    if (!dataset) return null;

    const tasksInRange = dataset.tasks.filter(
      (t) => t.due_date >= startDate && t.due_date <= today
    );
    const completedInRange = tasksInRange.filter((t) => t.completed).length;
    const pendingInRange = tasksInRange.filter((t) => !t.completed).length;
    const taskCompletionRate =
      tasksInRange.length > 0 ? Math.round((completedInRange / tasksInRange.length) * 100) : 0;

    // Goals achievement rate (overall milestone completion across active & completed goals)
    const relevantGoals = dataset.goals.filter((g) => g.status !== 'archived');
    const goalProgressValues = relevantGoals.map((g) => {
      const ms = dataset.goal_milestones.filter((m) => m.goal_id === g.id);
      if (ms.length === 0) return g.status === 'completed' ? 100 : 0;
      return Math.round((ms.filter((m) => m.completed).length / ms.length) * 100);
    });
    const goalAchievementRate =
      goalProgressValues.length > 0
        ? Math.round(goalProgressValues.reduce((a, b) => a + b, 0) / goalProgressValues.length)
        : 0;

    // Habit consistency in date range
    const activeHabits = dataset.habits.filter((h) => !h.archived);
    const habitCheckinsInRange = dataset.habit_completions.filter(
      (c) =>
        c.date >= startDate &&
        c.date <= today &&
        activeHabits.some((h) => h.id === c.habit_id)
    );
    const possibleHabitChecks = activeHabits.length * daysSpan;
    const habitConsistency =
      possibleHabitChecks > 0
        ? Math.min(100, Math.round((habitCheckinsInRange.length / possibleHabitChecks) * 100))
        : 0;

    // Focus time in date range
    const focusInRange = dataset.focus_sessions.filter(
      (s) => s.date >= startDate && s.date <= today
    );
    const totalFocusMins = focusInRange.reduce((acc, s) => acc + s.duration_minutes, 0);

    // Trend series (bucket dynamically based on selected range)
    let trendData: { label: string; tasksDone: number; focusMins: number; habitsDone: number }[] = [];
    if (range === 'today') {
      trendData = [
        {
          label: 'Today',
          tasksDone: dataset.tasks.filter((t) => t.completed && t.due_date === today).length,
          focusMins: totalFocusMins,
          habitsDone: habitCheckinsInRange.length,
        },
      ];
    } else if (range === 'week') {
      trendData = Array.from({ length: 7 }, (_, i) => {
        const d = addDays(today, i - 6);
        return {
          label: parseISODate(d).toLocaleDateString(undefined, { weekday: 'short' }),
          tasksDone: dataset.tasks.filter((t) => t.completed && t.due_date === d).length,
          focusMins: dataset.focus_sessions.filter((s) => s.date === d).reduce((a, b) => a + b.duration_minutes, 0),
          habitsDone: dataset.habit_completions.filter((c) => c.date === d).length,
        };
      });
    } else if (range === 'month') {
      trendData = Array.from({ length: 6 }, (_, i) => {
        const bucketEnd = addDays(today, -(5 - i) * 5);
        const bucketStart = addDays(bucketEnd, -4);
        return {
          label: parseISODate(bucketEnd).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
          tasksDone: dataset.tasks.filter((t) => t.completed && t.due_date >= bucketStart && t.due_date <= bucketEnd).length,
          focusMins: dataset.focus_sessions.filter((s) => s.date >= bucketStart && s.date <= bucketEnd).reduce((a, b) => a + b.duration_minutes, 0),
          habitsDone: dataset.habit_completions.filter((c) => c.date >= bucketStart && c.date <= bucketEnd).length,
        };
      });
    } else {
      const bucketCount = range === 'quarter' ? 6 : 12;
      const stepDays = Math.round(daysSpan / bucketCount);
      trendData = Array.from({ length: bucketCount }, (_, i) => {
        const bucketEnd = addDays(today, -(bucketCount - 1 - i) * stepDays);
        const bucketStart = addDays(bucketEnd, -(stepDays - 1));
        return {
          label: parseISODate(bucketEnd).toLocaleDateString(undefined, { month: 'short', day: range === 'quarter' ? 'numeric' : undefined }),
          tasksDone: dataset.tasks.filter((t) => t.completed && t.due_date >= bucketStart && t.due_date <= bucketEnd).length,
          focusMins: dataset.focus_sessions.filter((s) => s.date >= bucketStart && s.date <= bucketEnd).reduce((a, b) => a + b.duration_minutes, 0),
          habitsDone: dataset.habit_completions.filter((c) => c.date >= bucketStart && c.date <= bucketEnd).length,
        };
      });
    }

    // Completed vs pending breakdown
    const breakdownData = [
      { name: 'Completed', value: completedInRange, color: '#6D28D9' },
      { name: 'Pending', value: pendingInRange, color: '#CBD5E1' },
    ];

    // Habit consistency breakdown per habit
    const habitBreakdown = activeHabits.map((h) => {
      const count = dataset.habit_completions.filter(
        (c) => c.habit_id === h.id && c.date >= startDate && c.date <= today
      ).length;
      const rate = Math.min(100, Math.round((count / daysSpan) * 100));
      return {
        name: h.name.length > 18 ? `${h.name.slice(0, 17)}…` : h.name,
        rate,
        count,
      };
    });

    // Tasks by category
    const catMap = new Map<string, number>();
    tasksInRange.forEach((t) => {
      catMap.set(t.category, (catMap.get(t.category) ?? 0) + 1);
    });
    const categoryData = Array.from(catMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    return {
      tasksTotal: tasksInRange.length,
      completedInRange,
      pendingInRange,
      taskCompletionRate,
      goalAchievementRate,
      habitConsistency,
      totalFocusMins,
      focusSessionCount: focusInRange.length,
      trendData,
      breakdownData,
      habitBreakdown,
      categoryData,
    };
  }, [dataset, daysSpan, range, startDate, today]);

  if (!dataset || !analytics) return null;

  const gridColor = resolvedTheme === 'dark' ? '#1E293B' : '#E2E8F0';
  const tickColor = resolvedTheme === 'dark' ? '#94A3B8' : '#64748B';
  const tooltipStyle = {
    backgroundColor: resolvedTheme === 'dark' ? '#0F172A' : '#FFFFFF',
    borderColor: resolvedTheme === 'dark' ? '#334155' : '#E2E8F0',
    borderRadius: '10px',
    fontSize: '12px',
    color: resolvedTheme === 'dark' ? '#F8FAFC' : '#0F172A',
  };

  return (
    <div className="space-y-6">
      {/* Header & Date Range Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Productivity Analytics
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Live insights computed from your stored tasks, goals, habits, and focus sessions.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 overflow-x-auto max-w-full">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                range === opt.id
                  ? 'bg-white dark:bg-[#11192C] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Task Completion Rate</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {analytics.taskCompletionRate}%
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {analytics.completedInRange} of {analytics.tasksTotal} tasks done
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Goal Achievement Rate</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#6D28D9] dark:text-[#A78BFA]">
            {analytics.goalAchievementRate}%
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Average milestone progress
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Habit Consistency</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {analytics.habitConsistency}%
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Across {dataset.habits.filter((h) => !h.archived).length} active habits
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Focus Time</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatMinutesAsHours(analytics.totalFocusMins)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {analytics.focusSessionCount} logged session{analytics.focusSessionCount === 1 ? '' : 's'}
          </div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Focus Time Trend
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-5">
            Cumulative focus minutes recorded across the selected timeframe
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.trendData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="focusGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6D28D9" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#6D28D9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="focusMins"
                  name="Focus (min)"
                  stroke="#6D28D9"
                  strokeWidth={2}
                  fill="url(#focusGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-4 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 p-5 flex flex-col">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Completed vs. Pending
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Task status breakdown for selected range
          </p>
          {analytics.tasksTotal === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
              No tasks scheduled in this range.
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-center">
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.breakdownData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={54}
                      outerRadius={78}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {analytics.breakdownData.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={idx === 0 ? '#6D28D9' : resolvedTheme === 'dark' ? '#334155' : '#E2E8F0'}
                        />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex items-center justify-center gap-6 text-xs">
                <span className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-200 tabular-nums">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#6D28D9]" />
                  Completed ({analytics.completedInRange})
                </span>
                <span className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-400 tabular-nums">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-300 dark:bg-slate-600" />
                  Pending ({analytics.pendingInRange})
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Habit Consistency by Routine
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-5">
            Completion rate (%) over the selected window
          </p>
          {analytics.habitBreakdown.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-slate-400">
              Add habits to visualize consistency.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.habitBreakdown} layout="vertical" margin={{ top: 0, right: 16, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridColor} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={115} tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="rate" name="Consistency %" fill="#7C3AED" radius={[0, 4, 4, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Tasks by Category
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-5">
            Where your planned effort is distributed
          </p>
          {analytics.categoryData.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-slate-400">
              No categorized tasks in this timeframe.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.categoryData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                  <XAxis dataKey="name" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Tasks" fill="#A78BFA" radius={[4, 4, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
