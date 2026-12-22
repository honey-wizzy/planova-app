import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Edit3,
  Trash2,
  MapPin,
  Clock,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { CalendarEvent, EventCategory } from '../types/schema';
import {
  addDays,
  formatTime12h,
  getMonthDays,
  getWeekDates,
  parseISODate,
  toISODate,
} from '../utils/dates';

type CalendarMode = 'month' | 'week' | 'day';

const EVENT_CATEGORIES: EventCategory[] = [
  'Work',
  'Meeting',
  'Personal',
  'Health',
  'Learning',
  'Other',
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface UnifiedItem {
  id: string;
  kind: 'event' | 'task' | 'goal';
  title: string;
  date: string;
  timeLabel: string;
  meta: string;
  completed?: boolean;
  rawEvent?: CalendarEvent;
}

export const CalendarView: React.FC = () => {
  const {
    dataset,
    addEvent,
    updateEvent,
    deleteEvent,
    setActiveRoute,
  } = useWorkspace();

  const todayStr = toISODate();
  const [mode, setMode] = useState<CalendarMode>('month');
  const [anchorDate, setAnchorDate] = useState(todayStr);
  const [selectedDate, setSelectedDate] = useState(todayStr);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CalendarEvent | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(todayStr);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [category, setCategory] = useState<EventCategory>('Work');
  const [location, setLocation] = useState('');

  const anchorObj = parseISODate(anchorDate);

  const itemsByDate = useMemo(() => {
    const map = new Map<string, UnifiedItem[]>();
    if (!dataset) return map;

    const push = (d: string, item: UnifiedItem) => {
      const list = map.get(d) ?? [];
      list.push(item);
      map.set(d, list);
    };

    dataset.calendar_events.forEach((ev) => {
      push(ev.date, {
        id: `ev_${ev.id}`,
        kind: 'event',
        title: ev.title,
        date: ev.date,
        timeLabel: `${formatTime12h(ev.start_time)} – ${formatTime12h(ev.end_time)}`,
        meta: `${ev.category}${ev.location ? ` · ${ev.location}` : ''}`,
        rawEvent: ev,
      });
    });

    dataset.tasks.forEach((t) => {
      push(t.due_date, {
        id: `task_${t.id}`,
        kind: 'task',
        title: t.title,
        date: t.due_date,
        timeLabel: t.due_time ? formatTime12h(t.due_time) : 'Task due',
        meta: `${t.category} · ${t.priority}${t.completed ? ' · Completed' : ''}`,
        completed: t.completed,
      });
    });

    dataset.goals
      .filter((g) => g.status !== 'archived')
      .forEach((g) => {
        push(g.target_date, {
          id: `goal_${g.id}`,
          kind: 'goal',
          title: g.title,
          date: g.target_date,
          timeLabel: 'Goal deadline',
          meta: `${g.timeframe} · ${g.category}`,
        });
      });

    return map;
  }, [dataset]);

  const monthCells = useMemo(
    () => getMonthDays(anchorObj.getFullYear(), anchorObj.getMonth()),
    [anchorObj]
  );

  const weekDates = useMemo(() => getWeekDates(anchorDate), [anchorDate]);

  const openCreateModal = (presetDate: string = selectedDate) => {
    setEditingEvent(null);
    setTitle('');
    setDescription('');
    setDate(presetDate);
    setStartTime('09:00');
    setEndTime('10:00');
    setCategory('Work');
    setLocation('');
    setModalOpen(true);
  };

  const openEditModal = (ev: CalendarEvent) => {
    setEditingEvent(ev);
    setTitle(ev.title);
    setDescription(ev.description);
    setDate(ev.date);
    setStartTime(ev.start_time);
    setEndTime(ev.end_time);
    setCategory(ev.category);
    setLocation(ev.location);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const payload = {
      title: title.trim(),
      description: description.trim(),
      date,
      start_time: startTime,
      end_time: endTime,
      category,
      location: location.trim(),
    };
    if (editingEvent) {
      updateEvent(editingEvent.id, payload);
    } else {
      addEvent(payload);
    }
    setSelectedDate(date);
    setModalOpen(false);
  };

  const navigatePeriod = (dir: -1 | 1) => {
    if (mode === 'month') {
      const next = new Date(anchorObj.getFullYear(), anchorObj.getMonth() + dir, 1);
      setAnchorDate(toISODate(next));
    } else if (mode === 'week') {
      setAnchorDate(addDays(anchorDate, dir * 7));
    } else {
      const next = addDays(anchorDate, dir);
      setAnchorDate(next);
      setSelectedDate(next);
    }
  };

  const periodTitle = useMemo(() => {
    if (mode === 'month') {
      return anchorObj.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    }
    if (mode === 'week') {
      const first = parseISODate(weekDates[0]);
      const last = parseISODate(weekDates[6]);
      return `${first.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${last.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`;
    }
    return anchorObj.toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }, [anchorObj, mode, weekDates]);

  if (!dataset) return null;

  const selectedItems = itemsByDate.get(selectedDate) ?? [];

  const chipStyle = (kind: UnifiedItem['kind']) => {
    if (kind === 'event') {
      return 'bg-[#EDE9FE] dark:bg-[#6D28D9]/25 text-[#5B21B6] dark:text-[#DDD6FE]';
    }
    if (kind === 'task') {
      return 'bg-sky-100 dark:bg-sky-900/35 text-sky-800 dark:text-sky-200';
    }
    return 'bg-emerald-100 dark:bg-emerald-900/35 text-emerald-800 dark:text-emerald-200';
  };

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Interactive Calendar
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Synced live with your Events, Tasks, and Goal Deadlines.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreateModal(selectedDate)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Event
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAnchorDate(todayStr);
              setSelectedDate(todayStr);
            }}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11192C] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => navigatePeriod(-1)}
            aria-label="Previous period"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11192C] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => navigatePeriod(1)}
            aria-label="Next period"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11192C] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="ml-2 text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
            {periodTitle}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {/* Legend */}
          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#6D28D9]" />
              Events
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" />
              Tasks
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
              Goals
            </span>
          </div>

          {/* View Switcher */}
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
            {(['day', 'week', 'month'] as CalendarMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                  mode === m
                    ? 'bg-white dark:bg-[#11192C] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Calendar Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className={mode === 'day' ? 'xl:col-span-12' : 'xl:col-span-8'}>
          {mode === 'month' && (
            <div className="rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800">
                {WEEKDAYS.map((wd) => (
                  <div
                    key={wd}
                    className="py-2.5 text-center text-xs font-medium text-slate-500 dark:text-slate-400"
                  >
                    {wd}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800/80">
                {monthCells.map((cell) => {
                  const dayItems = itemsByDate.get(cell.dateStr) ?? [];
                  const isToday = cell.dateStr === todayStr;
                  const isSelected = cell.dateStr === selectedDate;
                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      onClick={() => setSelectedDate(cell.dateStr)}
                      className={`min-h-[82px] sm:min-h-[104px] p-1.5 sm:p-2 text-left flex flex-col transition-colors ${
                        isSelected
                          ? 'bg-[#EDE9FE]/45 dark:bg-[#6D28D9]/15'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      } ${!cell.isCurrentMonth ? 'opacity-45' : ''}`}
                    >
                      <span
                        className={`w-6 h-6 inline-flex items-center justify-center rounded-md text-xs font-mono tabular-nums ${
                          isToday
                            ? 'bg-[#6D28D9] text-white font-semibold'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {cell.day}
                      </span>
                      <div className="mt-1 space-y-1 w-full overflow-hidden">
                        {dayItems.slice(0, 3).map((item) => (
                          <div
                            key={item.id}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-medium truncate ${chipStyle(item.kind)}`}
                          >
                            {item.title}
                          </div>
                        ))}
                        {dayItems.length > 3 && (
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 px-1 font-mono tabular-nums">
                            +{dayItems.length - 3} more
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {mode === 'week' && (
            <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
              {weekDates.map((d) => {
                const dt = parseISODate(d);
                const dayItems = itemsByDate.get(d) ?? [];
                const isToday = d === todayStr;
                const isSelected = d === selectedDate;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelectedDate(d)}
                    className={`min-h-[150px] p-3 rounded-xl bg-white dark:bg-[#11192C] border text-left flex flex-col transition-colors ${
                      isSelected
                        ? 'border-[#6D28D9]'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {dt.toLocaleDateString(undefined, { weekday: 'short' })}
                      </span>
                      <span
                        className={`w-6 h-6 rounded-md text-xs font-mono tabular-nums inline-flex items-center justify-center ${
                          isToday
                            ? 'bg-[#6D28D9] text-white font-semibold'
                            : 'text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {dt.getDate()}
                      </span>
                    </div>
                    <div className="space-y-1.5 flex-1">
                      {dayItems.length === 0 ? (
                        <span className="text-[11px] text-slate-400">Free</span>
                      ) : (
                        dayItems.map((item) => (
                          <div
                            key={item.id}
                            className={`px-2 py-1 rounded text-[11px] font-medium leading-tight ${chipStyle(item.kind)}`}
                          >
                            <div className="truncate">{item.title}</div>
                            <div className="text-[10px] opacity-75 truncate">{item.timeLabel}</div>
                          </div>
                        ))
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {mode === 'day' && (
            <div className="rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Schedule for {anchorObj.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
                </h3>
                <button
                  type="button"
                  onClick={() => openCreateModal(anchorDate)}
                  className="text-xs font-medium text-[#6D28D9] dark:text-[#A78BFA] hover:underline"
                >
                  + Add Event
                </button>
              </div>
              {(itemsByDate.get(anchorDate) ?? []).length === 0 ? (
                <div className="px-6 py-14 text-center text-sm text-slate-500 dark:text-slate-400">
                  No events, tasks, or goal deadlines scheduled on this day.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {(itemsByDate.get(anchorDate) ?? []).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-4 px-5 py-4"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-medium capitalize ${chipStyle(item.kind)}`}>
                            {item.kind}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {item.timeLabel}
                          </span>
                        </div>
                        <div className={`mt-1.5 text-sm font-semibold text-slate-900 dark:text-white ${item.completed ? 'line-through opacity-60' : ''}`}>
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {item.meta}
                        </div>
                      </div>
                      {item.rawEvent ? (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditModal(item.rawEvent!)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item.rawEvent!)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveRoute(item.kind === 'task' ? 'tasks' : 'goals')}
                          className="text-xs font-medium text-[#6D28D9] dark:text-[#A78BFA] hover:underline whitespace-nowrap shrink-0"
                        >
                          Open {item.kind === 'task' ? 'Planner' : 'Goals'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Selected Date Detail Drawer (for month/week mode) */}
        {mode !== 'day' && (
          <div className="xl:col-span-4 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 overflow-hidden sticky top-20">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {parseISODate(selectedDate).toLocaleDateString(undefined, {
                    weekday: 'short',
                    month: 'long',
                    day: 'numeric',
                  })}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                  {selectedItems.length} item{selectedItems.length === 1 ? '' : 's'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCreateModal(selectedDate)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-medium transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Event
              </button>
            </div>

            {selectedItems.length === 0 ? (
              <div className="px-5 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                Nothing scheduled for this date.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {selectedItems.map((item) => (
                  <div key={item.id} className="px-5 py-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-500 dark:text-slate-400 capitalize">
                          {item.kind} · <span className="tabular-nums">{item.timeLabel}</span>
                        </div>
                        <div className={`mt-1 text-sm font-medium text-slate-900 dark:text-white ${item.completed ? 'line-through opacity-60' : ''}`}>
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          {item.rawEvent?.location ? <MapPin className="w-3 h-3 shrink-0" /> : <Clock className="w-3 h-3 shrink-0" />}
                          <span className="truncate">{item.meta}</span>
                        </div>
                      </div>
                      {item.rawEvent ? (
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditModal(item.rawEvent!)}
                            aria-label="Edit event"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item.rawEvent!)}
                            aria-label="Delete event"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveRoute(item.kind === 'task' ? 'tasks' : 'goals')}
                          className="text-xs font-medium text-[#6D28D9] dark:text-[#A78BFA] hover:underline whitespace-nowrap shrink-0"
                        >
                          View
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Event Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEvent ? 'Edit Event' : 'Schedule Event'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Event Title *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Quarterly planning session"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm tabular-nums rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Start
              </label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 text-sm tabular-nums rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                End
              </label>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 text-sm tabular-nums rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
              >
                {EVENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Location / Link
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Desk, Video Call..."
                className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional agenda or notes..."
              className="w-full px-3.5 py-2 text-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40 resize-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white"
            >
              {editingEvent ? 'Save Event' : 'Add Event'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteEvent(deleteTarget.id);
        }}
        title="Delete event"
        message={`Remove “${deleteTarget?.title ?? ''}” from your calendar?`}
      />
    </div>
  );
};
