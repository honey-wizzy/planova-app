import React, { useMemo, useState } from 'react';
import {
  Plus,
  Check,
  Flame,
  Trophy,
  Edit3,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Repeat,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { Habit, HabitFrequency, TaskCategory } from '../types/schema';
import {
  calculateHabitStreaks,
  getMonthDays,
  toISODate,
} from '../utils/dates';

const CATEGORIES: TaskCategory[] = [
  'Personal',
  'Health & Fitness',
  'Professional',
  'Academic',
  'Business',
  'Projects',
  'Other',
];

const HABIT_COLORS = [
  '#6D28D9',
  '#0D9488',
  '#2563EB',
  '#D97706',
  '#DC2626',
  '#4F46E5',
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const HabitsView: React.FC = () => {
  const {
    dataset,
    addHabit,
    updateHabit,
    deleteHabit,
    toggleHabitCompletion,
  } = useWorkspace();

  const todayDate = new Date();
  const todayStr = toISODate(todayDate);

  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(null);
  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth());

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Habit | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Health & Fitness');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [targetDaysPerWeek, setTargetDaysPerWeek] = useState(7);
  const [reminderTime, setReminderTime] = useState('');
  const [color, setColor] = useState(HABIT_COLORS[0]);

  const activeHabits = useMemo(
    () => (dataset?.habits ?? []).filter((h) => !h.archived),
    [dataset?.habits]
  );

  const activeHabitId = selectedHabitId && activeHabits.some((h) => h.id === selectedHabitId)
    ? selectedHabitId
    : null;

  const monthCells = useMemo(() => getMonthDays(viewYear, viewMonth), [viewYear, viewMonth]);
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  const openCreateModal = () => {
    setEditingHabit(null);
    setName('');
    setDescription('');
    setCategory('Health & Fitness');
    setFrequency('daily');
    setTargetDaysPerWeek(7);
    setReminderTime('');
    setColor(HABIT_COLORS[0]);
    setModalOpen(true);
  };

  const openEditModal = (habit: Habit) => {
    setEditingHabit(habit);
    setName(habit.name);
    setDescription(habit.description);
    setCategory(habit.category);
    setFrequency(habit.frequency);
    setTargetDaysPerWeek(habit.target_days_per_week);
    setReminderTime(habit.reminder_time ?? '');
    setColor(habit.color);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const payload = {
      name: name.trim(),
      description: description.trim(),
      category,
      frequency,
      target_days_per_week: Number(targetDaysPerWeek) || 7,
      reminder_time: reminderTime || null,
      color,
    };
    if (editingHabit) {
      updateHabit(editingHabit.id, payload);
    } else {
      addHabit(payload);
    }
    setModalOpen(false);
  };

  const shiftMonth = (delta: number) => {
    const dt = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
  };

  if (!dataset) return null;

  const todayDoneSet = new Set(
    dataset.habit_completions.filter((c) => c.date === todayStr).map((c) => c.habit_id)
  );

  // Aggregate heatmap counts by date (filtered by activeHabitId if chosen)
  const heatmapByDate = new Map<string, number>();
  dataset.habit_completions.forEach((c) => {
    if (activeHabitId && c.habit_id !== activeHabitId) return;
    if (!activeHabits.some((h) => h.id === c.habit_id)) return;
    heatmapByDate.set(c.date, (heatmapByDate.get(c.date) ?? 0) + 1);
  });

  const maxPerDay = activeHabitId ? 1 : Math.max(1, activeHabits.length);

  const selectedHabit = activeHabitId
    ? activeHabits.find((h) => h.id === activeHabitId) ?? null
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Habit Tracker
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Build consistency with one-click daily check-ins, automatic streaks, and history grids.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Habit
        </button>
      </div>

      {/* Main Split Grid */}
      {activeHabits.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 px-6 py-14 text-center">
          <Repeat className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto mb-2.5" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No habits created yet.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Track daily routines to see live streaks and monthly consistency.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-medium transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Create First Habit
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Habits List */}
          <div className="xl:col-span-7 space-y-3">
            {activeHabits.map((habit) => {
              const checkedToday = todayDoneSet.has(habit.id);
              const stats = calculateHabitStreaks(habit.id, dataset.habit_completions, todayStr);
              const isSelected = activeHabitId === habit.id;

              return (
                <div
                  key={habit.id}
                  className={`rounded-xl bg-white dark:bg-[#11192C] border p-5 transition-colors ${
                    isSelected
                      ? 'border-[#6D28D9] dark:border-[#7C3AED]'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <button
                      type="button"
                      onClick={() => toggleHabitCompletion(habit.id, todayStr)}
                      aria-label={checkedToday ? `Undo check-in for ${habit.name}` : `Check in ${habit.name}`}
                      className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                        checkedToday
                          ? 'text-white border-transparent'
                          : 'border-slate-300 dark:border-slate-600 hover:border-[#6D28D9]'
                      }`}
                      style={checkedToday ? { backgroundColor: habit.color } : undefined}
                    >
                      {checkedToday && <Check className="w-4 h-4" />}
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedHabitId(isSelected ? null : habit.id)}
                          className="text-left min-w-0"
                        >
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {habit.name}
                          </h3>
                          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {habit.category} · <span className="capitalize">{habit.frequency}</span>
                            {habit.reminder_time && ` · ${habit.reminder_time}`}
                          </div>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditModal(habit)}
                            aria-label={`Edit ${habit.name}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(habit)}
                            aria-label={`Delete ${habit.name}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {habit.description && (
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                          {habit.description}
                        </p>
                      )}

                      <div className="mt-4 grid grid-cols-3 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                        <div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">Current Streak</div>
                          <div className="mt-0.5 inline-flex items-center gap-1 text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                            <Flame className="w-3.5 h-3.5 text-amber-500" />
                            {stats.currentStreak}d
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">Best Streak</div>
                          <div className="mt-0.5 inline-flex items-center gap-1 text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                            <Trophy className="w-3.5 h-3.5 text-[#6D28D9] dark:text-[#A78BFA]" />
                            {stats.bestStreak}d
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">30-Day Rate</div>
                          <div className="mt-0.5 text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                            {stats.last30Rate}%
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Monthly Calendar Heatmap Panel */}
          <div className="xl:col-span-5 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 p-5 sticky top-20">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {selectedHabit ? selectedHabit.name : 'All Habits'} — History
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {selectedHabit
                    ? 'Click any date to toggle completion.'
                    : 'Select a habit on the left to edit past days.'}
                </p>
              </div>
              {selectedHabit && (
                <button
                  type="button"
                  onClick={() => setSelectedHabitId(null)}
                  className="text-xs font-medium text-[#6D28D9] dark:text-[#A78BFA] hover:underline whitespace-nowrap shrink-0"
                >
                  Show All
                </button>
              )}
            </div>

            {/* Month Selector */}
            <div className="flex items-center justify-between mb-3">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Previous month"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                {monthLabel}
              </span>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Next month"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 gap-1.5 mb-1.5">
              {WEEKDAYS.map((wd) => (
                <div
                  key={wd}
                  className="text-center text-[11px] font-medium text-slate-400 dark:text-slate-500 py-1"
                >
                  {wd}
                </div>
              ))}
            </div>

            {/* Heatmap Grid */}
            <div className="grid grid-cols-7 gap-1.5">
              {monthCells.map((cell) => {
                const count = heatmapByDate.get(cell.dateStr) ?? 0;
                const ratio = count / maxPerDay;
                const isToday = cell.dateStr === todayStr;
                const isFuture = cell.dateStr > todayStr;

                let bgClass = 'bg-slate-100 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400';
                if (count > 0) {
                  if (ratio >= 1) bgClass = 'bg-[#6D28D9] text-white';
                  else if (ratio >= 0.6) bgClass = 'bg-[#7C3AED]/75 text-white';
                  else if (ratio >= 0.3) bgClass = 'bg-[#A78BFA]/70 text-slate-900 dark:text-white';
                  else bgClass = 'bg-[#EDE9FE] dark:bg-[#6D28D9]/30 text-[#5B21B6] dark:text-[#DDD6FE]';
                }

                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    disabled={!selectedHabit || isFuture}
                    onClick={() => {
                      if (selectedHabit && !isFuture) {
                        toggleHabitCompletion(selectedHabit.id, cell.dateStr);
                      }
                    }}
                    title={`${cell.dateStr}: ${count} completion${count === 1 ? '' : 's'}`}
                    className={`aspect-square rounded-lg text-xs font-mono tabular-nums flex items-center justify-center transition-colors ${bgClass} ${
                      !cell.isCurrentMonth ? 'opacity-35' : ''
                    } ${isToday ? 'ring-2 ring-offset-1 ring-[#0F172A] dark:ring-[#A78BFA] dark:ring-offset-[#11192C]' : ''} ${
                      selectedHabit && !isFuture ? 'cursor-pointer hover:opacity-85' : 'cursor-default'
                    }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            {/* Intensity Legend */}
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Less</span>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-slate-100 dark:bg-slate-800/70" />
                <span className="w-3 h-3 rounded bg-[#EDE9FE] dark:bg-[#6D28D9]/30" />
                <span className="w-3 h-3 rounded bg-[#A78BFA]/70" />
                <span className="w-3 h-3 rounded bg-[#7C3AED]/75" />
                <span className="w-3 h-3 rounded bg-[#6D28D9]" />
              </div>
              <span>More</span>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Habit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingHabit ? 'Edit Habit' : 'New Habit'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Habit Name *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Morning walk or 30m focused reading"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short cue or habit definition..."
              className="w-full px-3.5 py-2 text-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Schedule
              </label>
              <select
                value={frequency}
                onChange={(e) => {
                  const next = e.target.value as HabitFrequency;
                  setFrequency(next);
                  if (next === 'daily') setTargetDaysPerWeek(7);
                  if (next === 'weekdays') setTargetDaysPerWeek(5);
                  if (next === 'weekends') setTargetDaysPerWeek(2);
                }}
                className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
              >
                <option value="daily">Daily</option>
                <option value="weekdays">Weekdays</option>
                <option value="weekends">Weekends</option>
                <option value="custom">Custom Weekly</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Target Days / Week
              </label>
              <input
                type="number"
                min={1}
                max={7}
                value={targetDaysPerWeek}
                onChange={(e) => setTargetDaysPerWeek(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm tabular-nums rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Reminder Time (optional)
              </label>
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="w-full px-3 py-2 text-sm tabular-nums rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Accent Color
            </label>
            <div className="flex items-center gap-2.5">
              {HABIT_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColor(hex)}
                  aria-label={`Select color ${hex}`}
                  className={`w-7 h-7 rounded-lg transition-transform ${
                    color === hex ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-[#11192C] scale-105' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white transition-colors"
            >
              {editingHabit ? 'Save Changes' : 'Create Habit'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteHabit(deleteTarget.id);
        }}
        title="Delete habit"
        message={`Delete “${deleteTarget?.name ?? ''}” and all of its completion history?`}
      />
    </div>
  );
};
