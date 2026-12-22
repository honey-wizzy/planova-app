import React, { useMemo, useState } from 'react';
import {
  Plus,
  Check,
  Edit3,
  Trash2,
  Pause,
  Play,
  Archive,
  ChevronDown,
  ChevronUp,
  Target,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type {
  Goal,
  GoalHorizon,
  GoalTimeframe,
  TaskCategory,
} from '../types/schema';
import { addDays, diffDays, formatShortDate, toISODate } from '../utils/dates';

const SHORT_TERM_FRAMES: GoalTimeframe[] = ['Daily', 'Weekly', 'Monthly'];
const LONG_TERM_FRAMES: GoalTimeframe[] = ['Quarterly', 'Annual', 'Life', 'Academic', 'Career', 'Business'];
const CATEGORIES: TaskCategory[] = [
  'Personal',
  'Academic',
  'Professional',
  'Business',
  'Health & Fitness',
  'Projects',
  'Other',
];

type GoalTab = 'active' | 'paused' | 'completed' | 'archived';

export const GoalsView: React.FC = () => {
  const {
    dataset,
    addGoal,
    updateGoal,
    setGoalStatus,
    deleteGoal,
    addMilestone,
    toggleMilestone,
    deleteMilestone,
  } = useWorkspace();

  const today = toISODate();
  const [statusTab, setStatusTab] = useState<GoalTab>('active');
  const [horizonFilter, setHorizonFilter] = useState<'all' | GoalHorizon>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>({});

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Goal | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [horizon, setHorizon] = useState<GoalHorizon>('short-term');
  const [timeframe, setTimeframe] = useState<GoalTimeframe>('Monthly');
  const [category, setCategory] = useState<TaskCategory>('Personal');
  const [targetDate, setTargetDate] = useState(addDays(today, 30));

  const openCreateModal = () => {
    setEditingGoal(null);
    setTitle('');
    setDescription('');
    setHorizon('short-term');
    setTimeframe('Monthly');
    setCategory('Personal');
    setTargetDate(addDays(today, 30));
    setModalOpen(true);
  };

  const openEditModal = (goal: Goal) => {
    setEditingGoal(goal);
    setTitle(goal.title);
    setDescription(goal.description);
    setHorizon(goal.horizon);
    setTimeframe(goal.timeframe);
    setCategory(goal.category);
    setTargetDate(goal.target_date);
    setModalOpen(true);
  };

  const handleHorizonChange = (next: GoalHorizon) => {
    setHorizon(next);
    setTimeframe(next === 'short-term' ? 'Monthly' : 'Quarterly');
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editingGoal) {
      updateGoal(editingGoal.id, {
        title: title.trim(),
        description: description.trim(),
        horizon,
        timeframe,
        category,
        target_date: targetDate,
      });
    } else {
      const created = addGoal({
        title: title.trim(),
        description: description.trim(),
        horizon,
        timeframe,
        category,
        target_date: targetDate,
        status: 'active',
      });
      setExpandedIds((prev) => ({ ...prev, [created.id]: true }));
      setStatusTab('active');
    }
    setModalOpen(false);
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAddMilestone = (e: React.FormEvent, goalId: string) => {
    e.preventDefault();
    const val = (milestoneInputs[goalId] ?? '').trim();
    if (!val) return;
    addMilestone(goalId, val, null);
    setMilestoneInputs((prev) => ({ ...prev, [goalId]: '' }));
  };

  const counts = useMemo(() => {
    const goals = dataset?.goals ?? [];
    return {
      active: goals.filter((g) => g.status === 'active').length,
      paused: goals.filter((g) => g.status === 'paused').length,
      completed: goals.filter((g) => g.status === 'completed').length,
      archived: goals.filter((g) => g.status === 'archived').length,
    };
  }, [dataset?.goals]);

  const filteredGoals = useMemo(() => {
    if (!dataset) return [];
    return dataset.goals
      .filter((g) => g.status === statusTab)
      .filter((g) => (horizonFilter === 'all' ? true : g.horizon === horizonFilter))
      .sort((a, b) => a.target_date.localeCompare(b.target_date));
  }, [dataset, horizonFilter, statusTab]);

  if (!dataset) return null;

  const statusTabs: { id: GoalTab; label: string; count: number }[] = [
    { id: 'active', label: 'Active', count: counts.active },
    { id: 'paused', label: 'Paused', count: counts.paused },
    { id: 'completed', label: 'Completed', count: counts.completed },
    { id: 'archived', label: 'Archived', count: counts.archived },
  ];

  const availableTimeframes = horizon === 'short-term' ? SHORT_TERM_FRAMES : LONG_TERM_FRAMES;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Goals & Milestones
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Progress is calculated automatically as you complete each milestone.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Goal
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {statusTabs.map((t) => {
            const active = statusTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setStatusTab(t.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#0F172A] dark:bg-[#6D28D9] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
              >
                <span>{t.label}</span>
                <span className={`font-mono tabular-nums text-[11px] ${active ? 'text-white/80' : 'text-slate-400'}`}>
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 self-start sm:self-auto">
          {(['all', 'short-term', 'long-term'] as const).map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHorizonFilter(h)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap capitalize ${
                horizonFilter === h
                  ? 'bg-white dark:bg-[#11192C] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {h === 'all' ? 'All Horizons' : h.replace('-', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Goals List */}
      {filteredGoals.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 px-6 py-14 text-center">
          <Target className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto mb-2.5" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No {statusTab} goals found.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Break ambitious plans into measurable milestones to track progress clearly.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-medium transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Create Goal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredGoals.map((goal) => {
            const milestones = dataset.goal_milestones
              .filter((m) => m.goal_id === goal.id)
              .sort((a, b) => a.sort_order - b.sort_order);
            const doneCount = milestones.filter((m) => m.completed).length;
            const progress = milestones.length > 0 ? Math.round((doneCount / milestones.length) * 100) : goal.status === 'completed' ? 100 : 0;
            const daysLeft = diffDays(goal.target_date, today);
            const isExpanded = expandedIds[goal.id] !== false; // default expanded so milestones are immediately accessible

            return (
              <div
                key={goal.id}
                className="flex flex-col rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 overflow-hidden"
              >
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="capitalize">{goal.horizon.replace('-', ' ')}</span>
                        <span aria-hidden="true">·</span>
                        <span>{goal.timeframe}</span>
                        <span aria-hidden="true">·</span>
                        <span>{goal.category}</span>
                      </div>
                      <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-white leading-snug">
                        {goal.title}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(goal)}
                        aria-label="Edit goal"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {goal.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => setGoalStatus(goal.id, 'paused')}
                          aria-label="Pause goal"
                          title="Pause goal"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Pause className="w-4 h-4" />
                        </button>
                      )}
                      {(goal.status === 'paused' || goal.status === 'archived') && (
                        <button
                          type="button"
                          onClick={() => setGoalStatus(goal.id, 'active')}
                          aria-label="Resume goal"
                          title="Resume goal"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Play className="w-4 h-4" />
                        </button>
                      )}
                      {goal.status !== 'archived' && (
                        <button
                          type="button"
                          onClick={() => setGoalStatus(goal.id, 'archived')}
                          aria-label="Archive goal"
                          title="Archive goal"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Archive className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(goal)}
                        aria-label="Delete goal"
                        title="Delete goal"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {goal.description && (
                    <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {goal.description}
                    </p>
                  )}

                  {/* Progress Bar & Deadline */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                        Target {formatShortDate(goal.target_date)} ·{' '}
                        <span
                          className={
                            goal.status === 'active' && daysLeft < 0
                              ? 'text-rose-600 dark:text-rose-400 font-medium'
                              : goal.status === 'active' && daysLeft <= 7
                                ? 'text-amber-600 dark:text-amber-400 font-medium'
                                : ''
                          }
                        >
                          {goal.status === 'completed'
                            ? 'Achieved'
                            : daysLeft < 0
                              ? `${Math.abs(daysLeft)}d overdue`
                              : daysLeft === 0
                                ? 'Due today'
                                : `${daysLeft}d remaining`}
                        </span>
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                        {progress}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          progress === 100 ? 'bg-emerald-600' : 'bg-[#6D28D9]'
                        }`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Milestones Section */}
                <div className="border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-[#0D1526]/60">
                  <button
                    type="button"
                    onClick={() => toggleExpand(goal.id)}
                    className="w-full flex items-center justify-between px-5 py-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                  >
                    <span className="tabular-nums">
                      Milestones ({doneCount}/{milestones.length})
                    </span>
                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>

                  {isExpanded && (
                    <div className="px-5 pb-4 space-y-2">
                      {milestones.map((ms) => (
                        <div
                          key={ms.id}
                          className="group flex items-center gap-2.5 py-1"
                        >
                          <button
                            type="button"
                            onClick={() => toggleMilestone(ms.id)}
                            aria-label={ms.completed ? 'Mark milestone incomplete' : 'Mark milestone complete'}
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                              ms.completed
                                ? 'bg-[#6D28D9] border-[#6D28D9] text-white'
                                : 'border-slate-300 dark:border-slate-600 hover:border-[#6D28D9]'
                            }`}
                          >
                            {ms.completed && <Check className="w-3 h-3" />}
                          </button>
                          <span
                            className={`flex-1 text-xs min-w-0 truncate ${
                              ms.completed
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {ms.title}
                          </span>
                          {ms.due_date && (
                            <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                              {formatShortDate(ms.due_date)}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteMilestone(ms.id)}
                            aria-label={`Remove milestone ${ms.title}`}
                            className="p-1 text-slate-400 hover:text-rose-500 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}

                      <form
                        onSubmit={(e) => handleAddMilestone(e, goal.id)}
                        className="flex items-center gap-2 pt-2"
                      >
                        <input
                          type="text"
                          value={milestoneInputs[goal.id] ?? ''}
                          onChange={(e) =>
                            setMilestoneInputs((prev) => ({ ...prev, [goal.id]: e.target.value }))
                          }
                          placeholder="Add a milestone..."
                          className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/35"
                        />
                        <button
                          type="submit"
                          disabled={!(milestoneInputs[goal.id] ?? '').trim()}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                        >
                          Add
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Goal Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingGoal ? 'Edit Goal' : 'Create Goal'}
      >
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Goal Title *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Publish my research portfolio"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Why this matters
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Define success criteria or outcome..."
              className="w-full px-3.5 py-2 text-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Horizon
              </label>
              <select
                value={horizon}
                onChange={(e) => handleHorizonChange(e.target.value as GoalHorizon)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
              >
                <option value="short-term">Short-Term</option>
                <option value="long-term">Long-Term</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Timeframe
              </label>
              <select
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value as GoalTimeframe)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
              >
                {availableTimeframes.map((tf) => (
                  <option key={tf} value={tf}>{tf}</option>
                ))}
              </select>
            </div>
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
                Target Date
              </label>
              <input
                type="date"
                required
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-3 py-2 text-sm tabular-nums rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
              />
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
              {editingGoal ? 'Save Changes' : 'Create Goal'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteGoal(deleteTarget.id);
        }}
        title="Delete goal"
        message={`Delete “${deleteTarget?.title ?? ''}” and all of its milestones? Linked tasks will remain in your planner.`}
      />
    </div>
  );
};
