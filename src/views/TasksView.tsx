import React, { useMemo, useState } from 'react';
import {
  Check,
  Plus,
  Search,
  Edit3,
  Trash2,
  Clock,
  Calendar as CalendarIcon,
  Repeat,
  ArrowUpDown,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type {
  Task,
  TaskCategory,
  TaskPriority,
  TaskRecurrence,
} from '../types/schema';
import {
  addDays,
  formatRelativeDate,
  formatTime12h,
  toISODate,
} from '../utils/dates';

type TaskFilterTab = 'today' | 'upcoming' | 'all' | 'completed' | 'overdue';
type SortOption = 'date' | 'priority' | 'title';

const PRIORITIES: TaskPriority[] = ['Low', 'Medium', 'High', 'Urgent'];
const CATEGORIES: TaskCategory[] = [
  'Personal',
  'Academic',
  'Professional',
  'Business',
  'Health & Fitness',
  'Projects',
  'Other',
];
const RECURRENCES: { value: TaskRecurrence; label: string }[] = [
  { value: 'none', label: 'No repeat' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekdays', label: 'Weekdays' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

const PRIORITY_RANK: Record<TaskPriority, number> = {
  Urgent: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

export const TasksView: React.FC = () => {
  const {
    dataset,
    addTask,
    updateTask,
    toggleTaskCompletion,
    deleteTask,
  } = useWorkspace();

  const today = toISODate();
  const [tab, setTab] = useState<TaskFilterTab>('today');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<TaskCategory | 'All'>('All');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'All'>('All');
  const [sortBy, setSortBy] = useState<SortOption>('date');

  // Inline quick add
  const [quickTitle, setQuickTitle] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  // Inline title editing
  const [inlineEditId, setInlineEditId] = useState<string | null>(null);
  const [inlineEditValue, setInlineEditValue] = useState('');

  // Form fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(today);
  const [dueTime, setDueTime] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [category, setCategory] = useState<TaskCategory>('Personal');
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('none');
  const [goalId, setGoalId] = useState<string>('');
  const [notes, setNotes] = useState('');

  const openCreateModal = () => {
    setEditingTask(null);
    setTitle('');
    setDescription('');
    setDueDate(tab === 'upcoming' ? addDays(today, 1) : today);
    setDueTime('');
    setPriority('Medium');
    setCategory(categoryFilter !== 'All' ? categoryFilter : 'Personal');
    setRecurrence('none');
    setGoalId('');
    setNotes('');
    setModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description);
    setDueDate(task.due_date);
    setDueTime(task.due_time ?? '');
    setPriority(task.priority);
    setCategory(task.category);
    setRecurrence(task.recurrence);
    setGoalId(task.goal_id ?? '');
    setNotes(task.notes);
    setModalOpen(true);
  };

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const payload = {
      title: title.trim(),
      description: description.trim(),
      due_date: dueDate || today,
      due_time: dueTime || null,
      priority,
      category,
      recurrence,
      goal_id: goalId || null,
      notes: notes.trim(),
    };
    if (editingTask) {
      updateTask(editingTask.id, payload);
    } else {
      addTask(payload);
    }
    setModalOpen(false);
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    addTask({
      title: quickTitle.trim(),
      description: '',
      due_date: tab === 'upcoming' ? addDays(today, 1) : today,
      due_time: null,
      priority: 'Medium',
      category: categoryFilter !== 'All' ? categoryFilter : 'Personal',
      recurrence: 'none',
      goal_id: null,
      notes: '',
    });
    setQuickTitle('');
  };

  const counts = useMemo(() => {
    const tasks = dataset?.tasks ?? [];
    return {
      today: tasks.filter((t) => t.due_date === today && !t.completed).length,
      upcoming: tasks.filter((t) => t.due_date > today && !t.completed).length,
      all: tasks.filter((t) => !t.completed).length,
      completed: tasks.filter((t) => t.completed).length,
      overdue: tasks.filter((t) => t.due_date < today && !t.completed).length,
    };
  }, [dataset?.tasks, today]);

  const filteredTasks = useMemo(() => {
    if (!dataset) return [];
    const q = search.trim().toLowerCase();
    return dataset.tasks
      .filter((t) => {
        if (tab === 'today') return t.due_date === today;
        if (tab === 'upcoming') return t.due_date > today && !t.completed;
        if (tab === 'completed') return t.completed;
        if (tab === 'overdue') return t.due_date < today && !t.completed;
        return true;
      })
      .filter((t) => (categoryFilter === 'All' ? true : t.category === categoryFilter))
      .filter((t) => (priorityFilter === 'All' ? true : t.priority === priorityFilter))
      .filter(
        (t) =>
          !q ||
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.notes.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (tab !== 'completed' && a.completed !== b.completed) {
          return Number(a.completed) - Number(b.completed);
        }
        if (sortBy === 'priority') {
          return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] || a.due_date.localeCompare(b.due_date);
        }
        if (sortBy === 'title') {
          return a.title.localeCompare(b.title);
        }
        return (
          a.due_date.localeCompare(b.due_date) ||
          (a.due_time || '99:99').localeCompare(b.due_time || '99:99')
        );
      });
  }, [categoryFilter, dataset, priorityFilter, search, sortBy, tab, today]);

  if (!dataset) return null;

  const tabs: { id: TaskFilterTab; label: string; count: number }[] = [
    { id: 'today', label: 'Today', count: counts.today },
    { id: 'upcoming', label: 'Upcoming', count: counts.upcoming },
    { id: 'overdue', label: 'Overdue', count: counts.overdue },
    { id: 'all', label: 'All Tasks', count: counts.all },
    { id: 'completed', label: 'Completed', count: counts.completed },
  ];

  const priorityClass = (p: TaskPriority) => {
    if (p === 'Urgent') return 'text-rose-600 dark:text-rose-400 font-medium';
    if (p === 'High') return 'text-amber-600 dark:text-amber-400 font-medium';
    if (p === 'Medium') return 'text-[#6D28D9] dark:text-[#A78BFA]';
    return 'text-slate-500 dark:text-slate-400';
  };

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Daily Planner & Tasks
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Organize priorities, recurring routines, and linked goal deliverables.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Task
        </button>
      </div>

      {/* View Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1">
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#0F172A] dark:bg-[#6D28D9] text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800'
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`font-mono tabular-nums text-[11px] ${
                  active ? 'text-white/80' : 'text-slate-400'
                }`}
              >
                {item.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Inline Quick Add */}
      <form onSubmit={handleQuickAdd} className="flex items-center gap-2.5">
        <input
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder={`Quick add a task for ${tab === 'upcoming' ? 'tomorrow' : 'today'}...`}
          className="flex-1 px-4 py-2.5 text-sm rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/35 focus:border-[#6D28D9]"
        />
        <button
          type="submit"
          disabled={!quickTitle.trim()}
          className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 dark:hover:bg-slate-600 disabled:opacity-40 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
        >
          Add
        </button>
      </form>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter tasks by title, description, or notes..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-lg bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/35"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as TaskCategory | 'All')}
            aria-label="Filter by category"
            className="px-3 py-2 text-xs font-medium rounded-lg bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/35"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'All')}
            aria-label="Filter by priority"
            className="px-3 py-2 text-xs font-medium rounded-lg bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/35"
          >
            <option value="All">All Priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort tasks"
              className="bg-transparent text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="date">Due Date</option>
              <option value="priority">Priority</option>
              <option value="title">Title (A–Z)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Task List */}
      <div className="rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 overflow-hidden">
        {filteredTasks.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No tasks match this view.
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Add a new task or adjust your search and filter criteria.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-medium transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Create Task
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredTasks.map((task) => {
              const linkedGoal = task.goal_id
                ? dataset.goals.find((g) => g.id === task.goal_id)
                : null;
              const isOverdue = !task.completed && task.due_date < today;

              return (
                <div
                  key={task.id}
                  className="group flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-3.5 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleTaskCompletion(task.id)}
                      aria-label={task.completed ? 'Reopen task' : 'Complete task'}
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        task.completed
                          ? 'bg-[#6D28D9] border-[#6D28D9] text-white'
                          : 'border-slate-300 dark:border-slate-600 hover:border-[#6D28D9]'
                      }`}
                    >
                      {task.completed && <Check className="w-3.5 h-3.5" />}
                    </button>

                    <div className="flex-1 min-w-0">
                      {inlineEditId === task.id ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (inlineEditValue.trim()) {
                              updateTask(task.id, { title: inlineEditValue.trim() });
                            }
                            setInlineEditId(null);
                          }}
                          className="flex items-center gap-2"
                        >
                          <input
                            type="text"
                            autoFocus
                            value={inlineEditValue}
                            onChange={(e) => setInlineEditValue(e.target.value)}
                            onBlur={() => {
                              if (inlineEditValue.trim() && inlineEditValue.trim() !== task.title) {
                                updateTask(task.id, { title: inlineEditValue.trim() });
                              }
                              setInlineEditId(null);
                            }}
                            className="flex-1 px-2 py-1 text-sm rounded border border-[#6D28D9] bg-white dark:bg-[#0F172A] text-slate-900 dark:text-white focus:outline-none"
                          />
                        </form>
                      ) : (
                        <div
                          onDoubleClick={() => {
                            setInlineEditId(task.id);
                            setInlineEditValue(task.title);
                          }}
                          title="Double-click to edit title"
                          className={`text-sm font-medium cursor-text ${
                            task.completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {task.title}
                        </div>
                      )}

                      {task.description && (
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                          {task.description}
                        </p>
                      )}

                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className={priorityClass(task.priority)}>{task.priority}</span>
                        <span aria-hidden="true">·</span>
                        <span>{task.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`inline-flex items-center gap-1 tabular-nums ${isOverdue ? 'text-rose-600 dark:text-rose-400 font-medium' : ''}`}>
                          <CalendarIcon className="w-3 h-3" />
                          {formatRelativeDate(task.due_date, today)}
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
                        {task.recurrence !== 'none' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 capitalize">
                              <Repeat className="w-3 h-3" />
                              {task.recurrence}
                            </span>
                          </>
                        )}
                        {linkedGoal && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-[180px]">{linkedGoal.title}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Quick Actions & Reschedule */}
                  <div className="flex items-center gap-1.5 pl-8 sm:pl-0 shrink-0">
                    {!task.completed && (
                      <select
                        value=""
                        aria-label="Reschedule task"
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === 'today') updateTask(task.id, { due_date: today });
                          if (val === 'tomorrow') updateTask(task.id, { due_date: addDays(today, 1) });
                          if (val === 'next_week') updateTask(task.id, { due_date: addDays(today, 7) });
                        }}
                        className="px-2 py-1 text-[11px] rounded-md border border-slate-200 dark:border-slate-700 bg-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none"
                      >
                        <option value="" disabled>Reschedule</option>
                        <option value="today">Today</option>
                        <option value="tomorrow">Tomorrow</option>
                        <option value="next_week">In 7 days</option>
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditModal(task)}
                      aria-label={`Edit ${task.title}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(task)}
                      aria-label={`Delete ${task.title}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Task Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTask ? 'Edit Task' : 'New Task'}
      >
        <form onSubmit={handleSaveTask} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Task Title *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Prepare project roadmap presentation"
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
              placeholder="Optional context or key deliverables..."
              className="w-full px-3.5 py-2 text-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Due Date
              </label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm tabular-nums rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Due Time (optional)
              </label>
              <input
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="w-full px-3 py-2 text-sm tabular-nums rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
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
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Recurrence
              </label>
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as TaskRecurrence)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
              >
                {RECURRENCES.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Link to Goal
              </label>
              <select
                value={goalId}
                onChange={(e) => setGoalId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
              >
                <option value="">None</option>
                {dataset.goals.filter((g) => g.status !== 'archived').map((g) => (
                  <option key={g.id} value={g.id}>{g.title}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Reference links, reminders, or checklist notes..."
              className="w-full px-3.5 py-2 text-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40 resize-none"
            />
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
              {editingTask ? 'Save Changes' : 'Add Task'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteTask(deleteTarget.id);
        }}
        title="Delete task"
        message={`Are you sure you want to permanently delete “${deleteTarget?.title ?? ''}”?`}
      />
    </div>
  );
};
