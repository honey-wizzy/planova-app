import React, { useMemo } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useFocusTimer } from '../context/FocusTimerContext';
import type { FocusMode } from '../types/schema';
import { formatMinutesAsHours, formatTimestamp, toISODate } from '../utils/dates';

export const FocusView: React.FC = () => {
  const { dataset, resolvedTheme, updatePreferences } = useWorkspace();
  const {
    mode,
    isRunning,
    linkedTaskId,
    customMinutes,
    setLinkedTaskId,
    selectMode,
    setCustomMinutes,
    start,
    pause,
    reset,
    completeEarly,
    formattedTime,
    progressPercent,
    durationSeconds,
    remainingSeconds,
  } = useFocusTimer();

  const today = toISODate();

  const summary = useMemo(() => {
    const sessions = dataset?.focus_sessions ?? [];
    const todaySessions = sessions.filter((s) => s.date === today);
    const todayMinutes = todaySessions.reduce((acc, s) => acc + s.duration_minutes, 0);
    const totalMinutes = sessions.reduce((acc, s) => acc + s.duration_minutes, 0);
    return {
      todayCount: todaySessions.length,
      todayMinutes,
      totalCount: sessions.length,
      totalMinutes,
      recent: sessions.slice(0, 8),
    };
  }, [dataset?.focus_sessions, today]);

  if (!dataset) return null;

  const openTasks = dataset.tasks.filter((t) => !t.completed);
  const soundEnabled = dataset.user_preferences.sound_enabled !== false;

  const size = 264;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (progressPercent / 100) * circumference;

  const modes: { id: FocusMode; label: string; subtitle: string }[] = [
    { id: 'focus', label: 'Focus', subtitle: `${dataset.user_preferences.default_focus_minutes}m` },
    { id: 'short_break', label: 'Short Break', subtitle: `${dataset.user_preferences.default_short_break_minutes}m` },
    { id: 'long_break', label: 'Long Break', subtitle: `${dataset.user_preferences.default_long_break_minutes}m` },
    { id: 'custom', label: 'Custom', subtitle: `${customMinutes}m` },
  ];

  const isBreak = mode === 'short_break' || mode === 'long_break';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Focus Mode
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Timer keeps running accurately in the background while you navigate across PLANOVA.
          </p>
        </div>
        <button
          type="button"
          onClick={() => updatePreferences({ sound_enabled: !soundEnabled })}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11192C] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors self-start sm:self-auto"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4 text-[#6D28D9] dark:text-[#A78BFA]" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
          {soundEnabled ? 'Chime On' : 'Chime Muted'}
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Distraction-Free Timer Stage */}
        <div className="xl:col-span-7 rounded-2xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 px-6 py-8 sm:p-10 flex flex-col items-center">
          {/* Mode Segmented Selector */}
          <div className="flex flex-wrap items-center justify-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 mb-8">
            {modes.map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectMode(item.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-[#11192C] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {item.label} <span className="font-mono text-[11px] opacity-70">{item.subtitle}</span>
                </button>
              );
            })}
          </div>

          {mode === 'custom' && (
            <div className="flex items-center gap-3 mb-6">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Duration (minutes)
              </label>
              <input
                type="number"
                min={1}
                max={180}
                disabled={isRunning}
                value={customMinutes}
                onChange={(e) => setCustomMinutes(Number(e.target.value))}
                className="w-20 px-3 py-1.5 text-sm text-center font-mono tabular-nums rounded-lg bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40 disabled:opacity-50"
              />
            </div>
          )}

          {/* Circular Timer Ring */}
          <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
            <svg width={size} height={size} className="-rotate-90">
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={resolvedTheme === 'dark' ? '#1E293B' : '#EDE9FE'}
                strokeWidth={stroke}
              />
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={isBreak ? '#0D9488' : '#6D28D9'}
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                className="transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                {mode === 'focus'
                  ? 'Deep Focus'
                  : mode === 'short_break'
                    ? 'Short Break'
                    : mode === 'long_break'
                      ? 'Long Break'
                      : 'Custom Block'}
              </span>
              <span className="text-5xl font-bold font-mono tabular-nums tracking-tight text-slate-900 dark:text-white">
                {formattedTime}
              </span>
              <span className="mt-2 text-xs text-slate-400">
                {isRunning ? 'Session in progress' : remainingSeconds === 0 ? 'Finished' : 'Ready'}
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="mt-8 flex items-center gap-3">
            <button
              type="button"
              onClick={reset}
              aria-label="Reset timer"
              className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={isRunning ? pause : start}
              className={`inline-flex items-center gap-2 px-8 py-3.5 rounded-xl text-white text-sm font-semibold transition-colors shadow-sm ${
                isBreak
                  ? 'bg-teal-600 hover:bg-teal-700'
                  : 'bg-[#6D28D9] hover:bg-[#5B21B6]'
              }`}
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isRunning ? 'Pause' : remainingSeconds < durationSeconds && remainingSeconds > 0 ? 'Resume' : 'Start'}
            </button>

            {remainingSeconds < durationSeconds && remainingSeconds > 0 && !isBreak && (
              <button
                type="button"
                onClick={completeEarly}
                title="Log elapsed time and finish early"
                className="inline-flex items-center gap-1.5 px-3.5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Finish & Log
              </button>
            )}
          </div>

          {/* Linked Task Selector */}
          <div className="mt-8 w-full max-w-md pt-6 border-t border-slate-100 dark:border-slate-800">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
              Linked Active Task
            </label>
            <select
              value={linkedTaskId ?? ''}
              onChange={(e) => setLinkedTaskId(e.target.value || null)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
            >
              <option value="">Unlinked focus session</option>
              {openTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.priority})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Summary & Recent Sessions */}
        <div className="xl:col-span-5 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Today</div>
              <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {formatMinutesAsHours(summary.todayMinutes)}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {summary.todayCount} session{summary.todayCount === 1 ? '' : 's'}
              </div>
            </div>
            <div className="p-5 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">All Time</div>
              <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#6D28D9] dark:text-[#A78BFA]">
                {formatMinutesAsHours(summary.totalMinutes)}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {summary.totalCount} total sessions
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Recent Focus Sessions
              </h3>
            </div>
            {summary.recent.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                Complete a focus block to see it logged here.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {summary.recent.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {s.linked_task_title || 'Unlinked Focus Session'}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {formatTimestamp(s.completed_at)}
                      </div>
                    </div>
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#6D28D9] dark:text-[#A78BFA] shrink-0">
                      {s.duration_minutes}m
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
