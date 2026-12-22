import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  CheckSquare,
  Target,
  Repeat,
  FileText,
  Calendar,
  BookOpen,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import type { AppRoute } from '../types/schema';
import { formatRelativeDate } from '../utils/dates';

interface QuickSearchModalProps {
  open: boolean;
  onClose: () => void;
}

interface SearchResult {
  id: string;
  label: string;
  meta: string;
  route: AppRoute;
  type: 'Task' | 'Goal' | 'Habit' | 'Note' | 'Event' | 'Journal';
  journalDate?: string;
}

export const QuickSearchModal: React.FC<QuickSearchModalProps> = ({ open, onClose }) => {
  const { dataset, setActiveRoute, setPendingJournalDate } = useWorkspace();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const results = useMemo<SearchResult[]>(() => {
    if (!dataset) return [];
    const q = query.trim().toLowerCase();
    const list: SearchResult[] = [];

    dataset.tasks.forEach((t) => {
      if (!q || t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)) {
        list.push({
          id: `task_${t.id}`,
          label: t.title,
          meta: `${t.category} · ${formatRelativeDate(t.due_date)}${t.completed ? ' · Completed' : ''}`,
          route: 'tasks',
          type: 'Task',
        });
      }
    });

    dataset.goals.forEach((g) => {
      if (!q || g.title.toLowerCase().includes(q) || g.timeframe.toLowerCase().includes(q)) {
        list.push({
          id: `goal_${g.id}`,
          label: g.title,
          meta: `${g.timeframe} · Target ${formatRelativeDate(g.target_date)}`,
          route: 'goals',
          type: 'Goal',
        });
      }
    });

    dataset.habits.forEach((h) => {
      if (!q || h.name.toLowerCase().includes(q) || h.category.toLowerCase().includes(q)) {
        list.push({
          id: `habit_${h.id}`,
          label: h.name,
          meta: `${h.category} · ${h.frequency}`,
          route: 'habits',
          type: 'Habit',
        });
      }
    });

    dataset.calendar_events.forEach((e) => {
      if (!q || e.title.toLowerCase().includes(q) || e.category.toLowerCase().includes(q)) {
        list.push({
          id: `event_${e.id}`,
          label: e.title,
          meta: `${formatRelativeDate(e.date)} · ${e.start_time}–${e.end_time}`,
          route: 'calendar',
          type: 'Event',
        });
      }
    });

    dataset.notes.forEach((n) => {
      if (!q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q) || n.category.toLowerCase().includes(q)) {
        list.push({
          id: `note_${n.id}`,
          label: n.title,
          meta: `${n.category}${n.pinned ? ' · Pinned' : ''}`,
          route: 'notes',
          type: 'Note',
        });
      }
    });

    dataset.journal_entries.forEach((j) => {
      const hay = `${j.achievements} ${j.experiences} ${j.growth_reflection} ${j.tomorrow_focus}`.toLowerCase();
      if (!q || hay.includes(q) || j.date.includes(q)) {
        list.push({
          id: `jr_${j.id}`,
          label: `Journal — ${formatRelativeDate(j.date)}`,
          meta: j.achievements.slice(0, 56) || 'Daily reflection entry',
          route: 'notes',
          type: 'Journal',
          journalDate: j.date,
        });
      }
    });

    return list.slice(0, q ? 20 : 8);
  }, [dataset, query]);

  if (!open) return null;

  const iconFor = (type: SearchResult['type']) => {
    switch (type) {
      case 'Task': return <CheckSquare className="w-4 h-4 text-slate-400" />;
      case 'Goal': return <Target className="w-4 h-4 text-slate-400" />;
      case 'Habit': return <Repeat className="w-4 h-4 text-slate-400" />;
      case 'Note': return <FileText className="w-4 h-4 text-slate-400" />;
      case 'Event': return <Calendar className="w-4 h-4 text-slate-400" />;
      case 'Journal': return <BookOpen className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-slate-950/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Quick workspace search"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks, goals, habits, events, notes..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
          {results.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No matching records found for “{query}”.
            </div>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.journalDate) {
                    setPendingJournalDate(item.journalDate);
                  }
                  setActiveRoute(item.route);
                  onClose();
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
              >
                <span className="shrink-0">{iconFor(item.type)}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {item.label}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {item.meta}
                  </div>
                </div>
                <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0">
                  {item.type}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
