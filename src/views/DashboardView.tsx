import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Flame,
  Plus,
  Timer,
  Target,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useWorkspace } from '../context/WorkspaceContext';
import { useFocusTimer } from '../context/FocusTimerContext';
import { MOTIVATIONAL_QUOTES, getDailyQuoteIndex } from '../data/quotes';
import {
  addDays,
  calculateHabitStreaks,
  diffDays,
  formatFullDate,
  formatMinutesAsHours,
  formatRelativeDate,
  formatTime12h,
  getGreeting,
  parseISODate,
  toISODate,
} from '../utils/dates';

export const DashboardView: React.FC = () => {
  const {
    dataset,
    setActiveRoute,
    toggleTaskCompletion,
    toggleHabitCompletion,
    resolvedTheme,
  } = useWorkspace();
  const { isRunning, formattedTime } = useFocusTimer();

  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const today = toISODate(now);
  const dailyQuote = MOTIVATIONAL_QUOTES[getDailyQuoteIndex(today)];

  const metrics = useMemo(() => {
    if (!dataset) {
      return {
        totalToday: 0,
        completedToday: 0,
        pendingToday: 0,
        overdueCount: 0,
        completionRate: 0,
        totalFocusToday: 0,
        totalFocusWeek: 0,
        weeklyData: [] as { day: string; completed: number; focusMins: number }[],
        activeGoals: [] as {
          id: string;
          title: string;
          timeframe: string;
          target_date: string;
          daysLeft: number;
          progress: number;
          doneMs: number;
          totalMs: number;
        }[],
        todayTasks: [] as typeof dataset extends null ? never : NonNullable<typeof dataset>['tasks'],
      };
    }

    const todayTasks = dataset.tasks
      .filter((t) => t.due_date === today)
      .sort((a, b) => Number(a.completed) - Number(b.completed) || (a.due_time || '99:99').localeCompare(b.due_time || '99:99'));
    const completedToday = todayTasks.filter((t) => t.completed).length;
    const pendingToday = todayTasks.filter((t) => !t.completed).length;
    const overdueCount = dataset.tasks.filter((t) => !t.completed && t.due_date < today).length;
    const completionRate = todayTasks.length > 0 ? Math.round((completedToday / todayTasks.length) * 100) : 0;

    const totalFocusToday = dataset.focus_sessions
      .filter((s) => s.date === today)
      .reduce((sum, s) => sum + s.duration_minutes, 0);

    const weekStart = addDays(today, -6);
    const totalFocusWeek = dataset.focus_sessions
      .filter((s) => s.date >= weekStart && s.date <= today)
      .reduce((sum, s) => sum + s.duration_minutes, 0);

    // Weekly productivity chart (last 7 days)
    const weeklyData = Array.from({ length: 7 }, (_, i) => {
      const dateStr = addDays(today, i - 6);
      const dayLabel = parseISODate(dateStr).toLocaleDateString(undefined, { weekday: 'short' });
      const completedOnDay = dataset.tasks.filter(
        (t) => t.completed && (t.completed_at ? t.completed_at.slice(0, 10) === dateStr : t.due_date === dateStr)
      ).length;
      const focusMins = dataset.focus_sessions
        .filter((s) => s.date === dateStr)
        .reduce((sum, s) => sum + s.duration_minutes, 0);
      return {
        day: dayLabel,
        completed: completedOnDay,
        focusMins,
      };
    });

    const activeGoals = dataset.goals
      .filter((g) => g.status === 'active')
      .map((g) => {
        const ms = dataset.goal_milestones.filter((m) => m.goal_id === g.id);
        const doneMs = ms.filter((m) => m.completed).length;
        const progress = ms.length > 0 ? Math.round((doneMs / ms.length) * 100) : 0;
        return {
          id: g.id,
          title: g.title,
          timeframe: g.timeframe,
          target_date: g.target_date,
          daysLeft: diffDays(g.target_date, today),
          progress,
          doneMs,
          totalMs: ms.length,
        };
      })
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .slice(0, 4);

    return {
      totalToday: todayTasks.length,
      completedToday,
      pendingToday,
      overdueCount,
      completionRate,
      totalFocusToday,
      totalFocusWeek,
      weeklyData,
      activeGoals,
      todayTasks,
    };
  }, [dataset, today]);

  if (!dataset) return null;

  const activeHabits = dataset.habits.filter((h) => !h.archived);
  const completedHabitIdsToday = new Set(
    dataset.habit_completions.filter((c) => c.date === today).map((c) => c.habit_id)
  );

  // SVG progress ring geometry
  const ringSize = 84;
  const strokeWidth = 7;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (metrics.completionRate / 100) * circumference;

  const chartGridColor = resolvedTheme === 'dark' ? '#1E293B' : '#E2E8F0';
  const chartTextColor = resolvedTheme === 'dark' ? '#94A3B8' : '#64748B';

  const liveClock = now.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div className="space-y-6">
      {/* Greeting Header & Quote */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span>{formatFullDate(now)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{liveClock}</span>
            <span aria-hidden="true">·</span>
            <span>{dataset.profiles.working_hours_start}–{dataset.profiles.working_hours_end}</span>
          </div>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {getGreeting(now.getHours())}, {dataset.profiles.display_name}
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            “{dailyQuote.text}” — <span className="text-slate-500 dark:text-slate-400">{dailyQuote.author}</span>
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveRoute('focus')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11192C] text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Timer className="w-4 h-4 text-[#6D28D9] dark:text-[#A78BFA]" />
            {isRunning ? `Focus ${formattedTime}` : 'Start Focus'}
          </button>
          <button
            type="button"
            onClick={() => setActiveRoute('tasks')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Plan Day
          </button>
        </div>
      </section>

      {/* Daily KPI Strip + Progress Ring */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
        {/* Progress Ring Card */}
        <div className="md:col-span-2 xl:col-span-1 flex items-center gap-4 p-5 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800">
          <div className="relative shrink-0" style={{ width: ringSize, height: ringSize }}>
            <svg width={ringSize} height={ringSize} className="-rotate-90">
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke={resolvedTheme === 'dark' ? '#1E293B' : '#EDE9FE'}
                strokeWidth={strokeWidth}
              />
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke="#6D28D9"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {metrics.completionRate}%
            </span>
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Daily Completion</div>
            <div className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
              {metrics.completedToday} / {metrics.totalToday}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">tasks done today</div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveRoute('tasks')}
          className="text-left p-5 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Today’s Tasks</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {metrics.totalToday}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {metrics.pendingToday} remaining
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveRoute('tasks')}
          className="text-left p-5 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Completed Today</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {metrics.completedToday}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {metrics.completionRate}% of plan
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveRoute('tasks')}
          className="text-left p-5 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Overdue Tasks</div>
          <div
            className={`mt-2 text-2xl font-bold font-mono tabular-nums ${
              metrics.overdueCount > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            {metrics.overdueCount}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {metrics.overdueCount > 0 ? 'Needs rescheduling' : 'All caught up'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveRoute('focus')}
          className="text-left p-5 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Focus Time</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#6D28D9] dark:text-[#A78BFA]">
            {formatMinutesAsHours(metrics.totalFocusToday)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {formatMinutesAsHours(metrics.totalFocusWeek)} past 7 days
          </div>
        </button>
      </section>

      {/* Main 2-Column Workspace Grid */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Today's Plan + Weekly Chart */}
        <div className="xl:col-span-7 space-y-6">
          {/* Today's Agenda */}
          <div className="rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Today’s Priorities
              </h3>
              <button
                type="button"
                onClick={() => setActiveRoute('tasks')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#6D28D9] dark:text-[#A78BFA] hover:underline whitespace-nowrap"
              >
                Open Planner
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {metrics.todayTasks.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No tasks scheduled for today yet.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveRoute('tasks')}
                  className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-medium transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add First Task
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {metrics.todayTasks.slice(0, 6).map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => toggleTaskCompletion(task.id)}
                      aria-label={task.completed ? 'Mark task incomplete' : 'Mark task complete'}
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        task.completed
                          ? 'bg-[#6D28D9] border-[#6D28D9] text-white'
                          : 'border-slate-300 dark:border-slate-600 hover:border-[#6D28D9]'
                      }`}
                    >
                      {task.completed && <Check className="w-3.5 h-3.5" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div
                        className={`text-sm font-medium truncate ${
                          task.completed
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.title}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>{task.category}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            task.priority === 'Urgent'
                              ? 'text-rose-600 dark:text-rose-400 font-medium'
                              : task.priority === 'High'
                                ? 'text-amber-600 dark:text-amber-400 font-medium'
                                : ''
                          }
                        >
                          {task.priority}
                        </span>
                        {task.due_time && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="w-3 h-3" />
                              {formatTime12h(task.due_time)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Weekly Productivity Chart */}
          <div className="rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Weekly Productivity
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Tasks completed and focus minutes logged over the last 7 days
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveRoute('analytics')}
                className="text-xs font-medium text-[#6D28D9] dark:text-[#A78BFA] hover:underline whitespace-nowrap"
              >
                Full Analytics
              </button>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.weeklyData} margin={{ top: 4, right: 6, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartGridColor} />
                  <XAxis
                    dataKey="day"
                    tick={{ fill: chartTextColor, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: chartTextColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: resolvedTheme === 'dark' ? '#0F172A' : '#FFFFFF',
                      borderColor: resolvedTheme === 'dark' ? '#334155' : '#E2E8F0',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: resolvedTheme === 'dark' ? '#F8FAFC' : '#0F172A',
                    }}
                  />
                  <Bar dataKey="focusMins" name="Focus (min)" fill="#6D28D9" radius={[4, 4, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="completed" name="Tasks Done" fill="#A78BFA" radius={[4, 4, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right Column: Habits Check-in + Active Goals */}
        <div className="xl:col-span-5 space-y-6">
          {/* Today's Habits Check-In */}
          <div className="rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Today’s Habits
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                  {activeHabits.filter((h) => completedHabitIdsToday.has(h.id)).length} of {activeHabits.length} checked in
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveRoute('habits')}
                className="text-xs font-medium text-[#6D28D9] dark:text-[#A78BFA] hover:underline whitespace-nowrap"
              >
                Manage
              </button>
            </div>
            {activeHabits.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No habits configured yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {activeHabits.map((habit) => {
                  const done = completedHabitIdsToday.has(habit.id);
                  const stats = calculateHabitStreaks(habit.id, dataset.habit_completions, today);
                  return (
                    <button
                      key={habit.id}
                      type="button"
                      onClick={() => toggleHabitCompletion(habit.id, today)}
                      className="w-full flex items-center gap-3 px-5 py-3.5 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          done
                            ? 'bg-[#6D28D9] border-[#6D28D9] text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {done && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className={`text-sm font-medium truncate ${done ? 'text-slate-500 dark:text-slate-400' : 'text-slate-900 dark:text-slate-100'}`}>
                          {habit.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {habit.category} · {stats.last30Rate}% last 30d
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-mono font-medium tabular-nums text-amber-600 dark:text-amber-400 shrink-0">
                        <Flame className="w-3.5 h-3.5" />
                        {stats.currentStreak}d
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Goals Overview */}
          <div className="rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Active Goals
              </h3>
              <button
                type="button"
                onClick={() => setActiveRoute('goals')}
                className="text-xs font-medium text-[#6D28D9] dark:text-[#A78BFA] hover:underline whitespace-nowrap"
              >
                View All
              </button>
            </div>
            {metrics.activeGoals.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <Target className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Set your first short-term or long-term goal.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {metrics.activeGoals.map((goal) => (
                  <button
                    key={goal.id}
                    type="button"
                    onClick={() => setActiveRoute('goals')}
                    className="w-full text-left px-5 py-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {goal.title}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {goal.timeframe} · {goal.doneMs}/{goal.totalMs} milestones ·{' '}
                          <span className={goal.daysLeft < 0 ? 'text-rose-600 dark:text-rose-400 font-medium' : ''}>
                            {goal.daysLeft < 0
                              ? `${Math.abs(goal.daysLeft)}d past due`
                              : goal.daysLeft === 0
                                ? 'Due today'
                                : `Due ${formatRelativeDate(goal.target_date, today)}`}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200 shrink-0">
                        {goal.progress}%
                      </span>
                    </div>
                    <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#6D28D9] transition-all duration-300"
                        style={{ width: `${goal.progress}%` }}
                      />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
