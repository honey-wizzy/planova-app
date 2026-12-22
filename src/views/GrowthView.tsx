import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  RefreshCw,
  ArrowRight,
  Award,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  MOTIVATIONAL_QUOTES,
  REFLECTION_PROMPTS,
  getDailyQuoteIndex,
} from '../data/quotes';
import { calculateHabitStreaks, formatMinutesAsHours, toISODate } from '../utils/dates';

interface Achievement {
  id: string;
  title: string;
  description: string;
  current: number;
  target: number;
  unit: string;
  unlocked: boolean;
}

export const GrowthView: React.FC = () => {
  const {
    dataset,
    toggleFavoriteQuote,
    setActiveRoute,
    setPendingJournalDate,
    setPendingJournalPromptField,
  } = useWorkspace();

  const today = toISODate();
  const baseIdx = getDailyQuoteIndex(today);
  const [quoteOffset, setQuoteOffset] = useState(0);
  const [quoteFilter, setQuoteFilter] = useState<'all' | 'favorites'>('all');

  const achievements = useMemo<Achievement[]>(() => {
    if (!dataset) return [];
    const completedTasks = dataset.tasks.filter((t) => t.completed).length;
    const completedGoals = dataset.goals.filter((g) => g.status === 'completed').length;
    const completedMilestones = dataset.goal_milestones.filter((m) => m.completed).length;
    const totalFocusMins = dataset.focus_sessions.reduce((s, f) => s + f.duration_minutes, 0);
    const totalJournalEntries = dataset.journal_entries.length;
    const bestStreakOverall = dataset.habits.reduce((max, h) => {
      const s = calculateHabitStreaks(h.id, dataset.habit_completions, today);
      return Math.max(max, s.bestStreak);
    }, 0);

    return [
      {
        id: 'ach_tasks_5',
        title: 'Momentum Builder',
        description: 'Complete 5 tasks across your daily planner.',
        current: completedTasks,
        target: 5,
        unit: 'tasks',
        unlocked: completedTasks >= 5,
      },
      {
        id: 'ach_tasks_25',
        title: 'Consistent Executor',
        description: 'Complete 25 total tasks.',
        current: completedTasks,
        target: 25,
        unit: 'tasks',
        unlocked: completedTasks >= 25,
      },
      {
        id: 'ach_streak_7',
        title: 'Seven-Day Rhythm',
        description: 'Maintain any habit streak for 7 consecutive days.',
        current: bestStreakOverall,
        target: 7,
        unit: 'days',
        unlocked: bestStreakOverall >= 7,
      },
      {
        id: 'ach_focus_120',
        title: 'Deep Work Practitioner',
        description: 'Log at least 120 minutes in Focus Mode.',
        current: totalFocusMins,
        target: 120,
        unit: 'min',
        unlocked: totalFocusMins >= 120,
      },
      {
        id: 'ach_milestones_5',
        title: 'Milestone Finisher',
        description: 'Check off 5 goal milestones.',
        current: completedMilestones,
        target: 5,
        unit: 'milestones',
        unlocked: completedMilestones >= 5,
      },
      {
        id: 'ach_goal_1',
        title: 'Goal Achieved',
        description: 'Complete an entire short-term or long-term goal.',
        current: completedGoals,
        target: 1,
        unit: 'goal',
        unlocked: completedGoals >= 1,
      },
      {
        id: 'ach_journal_3',
        title: 'Reflective Thinker',
        description: 'Record 3 personal journal entries.',
        current: totalJournalEntries,
        target: 3,
        unit: 'entries',
        unlocked: totalJournalEntries >= 3,
      },
      {
        id: 'ach_focus_600',
        title: 'Ten-Hour Deep Focus',
        description: 'Accumulate 10 hours (600 min) of focused work.',
        current: totalFocusMins,
        target: 600,
        unit: 'min',
        unlocked: totalFocusMins >= 600,
      },
    ];
  }, [dataset, today]);

  if (!dataset) return null;

  const favoriteIds = dataset.user_preferences.favorite_quote_ids ?? [];
  const featuredQuote = MOTIVATIONAL_QUOTES[(baseIdx + quoteOffset) % MOTIVATIONAL_QUOTES.length];
  const isFeaturedFav = favoriteIds.includes(featuredQuote.id);

  const displayedQuotes =
    quoteFilter === 'favorites'
      ? MOTIVATIONAL_QUOTES.filter((q) => favoriteIds.includes(q.id))
      : MOTIVATIONAL_QUOTES;

  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const totalFocusMins = dataset.focus_sessions.reduce((s, f) => s + f.duration_minutes, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Personal Growth & Achievements
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Daily perspective, reflection prompts, and milestones earned through real activity.
          </p>
        </div>
        <div className="text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums">
          {unlockedCount} of {achievements.length} achievements unlocked · {formatMinutesAsHours(totalFocusMins)} focus logged
        </div>
      </div>

      {/* Daily Motivational Quote Spotlight */}
      <section className="rounded-2xl bg-[#0B1221] text-white p-7 sm:p-10 border border-slate-800 flex flex-col justify-between gap-6">
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs font-medium text-[#A78BFA]">
            Daily Perspective · {featuredQuote.theme}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleFavoriteQuote(featuredQuote.id)}
              aria-label={isFeaturedFav ? 'Remove from favorites' : 'Save quote'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                isFeaturedFav
                  ? 'bg-[#6D28D9] text-white'
                  : 'bg-white/10 text-slate-200 hover:bg-white/15'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              {isFeaturedFav ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => setQuoteOffset((prev) => prev + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-slate-200 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Next
            </button>
          </div>
        </div>
        <blockquote
          className="text-xl sm:text-2xl lg:text-[26px] font-semibold leading-snug tracking-tight max-w-3xl text-white"
          style={{ textWrap: 'balance' }}
        >
          “{featuredQuote.text}”
        </blockquote>
        <div className="text-sm text-slate-400">
          — {featuredQuote.author}
        </div>
      </section>

      {/* Achievements Grid */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-[#6D28D9] dark:text-[#A78BFA]" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Earned Milestones
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {achievements.map((ach) => {
            const pct = Math.min(100, Math.round((ach.current / ach.target) * 100));
            return (
              <div
                key={ach.id}
                className={`p-5 rounded-xl bg-white dark:bg-[#11192C] border transition-colors ${
                  ach.unlocked
                    ? 'border-[#6D28D9]/50 dark:border-[#7C3AED]/60'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {ach.title}
                  </h4>
                  {ach.unlocked ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                  )}
                </div>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {ach.description}
                </p>
                <div className="mt-4">
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mb-1.5">
                    <span>
                      {Math.min(ach.current, ach.target)} / {ach.target} {ach.unit}
                    </span>
                    <span>{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        ach.unlocked ? 'bg-emerald-600' : 'bg-[#6D28D9]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Split: Reflection Prompts + Quote Library */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Guided Reflection Prompts */}
        <div className="xl:col-span-5 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Guided Reflection Prompts
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Jump straight into today’s journal editor
            </p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {REFLECTION_PROMPTS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setPendingJournalDate(today);
                  setPendingJournalPromptField(item.field);
                  setActiveRoute('notes');
                }}
                className="w-full text-left px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    {item.title}
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {item.prompt}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
              </button>
            ))}
          </div>
        </div>

        {/* Curated Quote Archive */}
        <div className="xl:col-span-7 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Quote Library
            </h3>
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setQuoteFilter('all')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  quoteFilter === 'all'
                    ? 'bg-white dark:bg-[#11192C] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                All ({MOTIVATIONAL_QUOTES.length})
              </button>
              <button
                type="button"
                onClick={() => setQuoteFilter('favorites')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  quoteFilter === 'favorites'
                    ? 'bg-white dark:bg-[#11192C] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Saved ({favoriteIds.length})
              </button>
            </div>
          </div>

          {displayedQuotes.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              No saved quotes yet. Bookmark favorites to keep them handy.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[420px] overflow-y-auto">
              {displayedQuotes.map((q) => {
                const saved = favoriteIds.includes(q.id);
                return (
                  <div key={q.id} className="flex items-start justify-between gap-4 px-5 py-4">
                    <div className="min-w-0">
                      <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                        “{q.text}”
                      </p>
                      <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                        {q.author} · {q.theme}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFavoriteQuote(q.id)}
                      aria-label={saved ? 'Remove favorite' : 'Save favorite'}
                      className={`p-1.5 rounded-lg transition-colors shrink-0 ${
                        saved
                          ? 'text-[#6D28D9] dark:text-[#A78BFA] bg-[#EDE9FE]/70 dark:bg-[#6D28D9]/20'
                          : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
