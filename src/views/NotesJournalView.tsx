import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Pin,
  Trash2,
  FileText,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Check,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { JournalMood, Note } from '../types/schema';
import {
  addDays,
  formatShortDate,
  formatTimestamp,
  parseISODate,
  toISODate,
} from '../utils/dates';

const NOTE_CATEGORIES = ['General', 'Systems', 'Business', 'Learning', 'Projects', 'Personal'];

const MOOD_OPTIONS: { value: JournalMood; label: string }[] = [
  { value: 'great', label: 'Energized' },
  { value: 'good', label: 'Focused' },
  { value: 'steady', label: 'Steady' },
  { value: 'reflective', label: 'Reflective' },
  { value: 'tired', label: 'Low Energy' },
];

export const NotesJournalView: React.FC = () => {
  const {
    dataset,
    addNote,
    updateNote,
    deleteNote,
    togglePinNote,
    upsertJournalEntry,
    deleteJournalEntry,
    pendingJournalDate,
    setPendingJournalDate,
    pendingJournalPromptField,
    setPendingJournalPromptField,
  } = useWorkspace();

  const todayStr = toISODate();
  const [subTab, setSubTab] = useState<'notes' | 'journal'>('notes');

  // --- Notes State ---
  const [noteSearch, setNoteSearch] = useState('');
  const [noteCatFilter, setNoteCatFilter] = useState<string>('All');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteCategory, setNoteCategory] = useState('General');
  const [noteContent, setNoteContent] = useState('');
  const [noteSavedAt, setNoteSavedAt] = useState<string | null>(null);
  const [deleteNoteTarget, setDeleteNoteTarget] = useState<Note | null>(null);
  const noteSaveTimer = useRef<number | null>(null);

  // --- Journal State ---
  const [journalDate, setJournalDate] = useState<string>(todayStr);
  const [achievements, setAchievements] = useState('');
  const [experiences, setExperiences] = useState('');
  const [growthReflection, setGrowthReflection] = useState('');
  const [tomorrowFocus, setTomorrowFocus] = useState('');
  const [mood, setMood] = useState<JournalMood>('good');
  const [journalStatus, setJournalStatus] = useState<'saved' | 'saving'>('saved');
  const [deleteJournalId, setDeleteJournalId] = useState<string | null>(null);
  const journalSaveTimer = useRef<number | null>(null);

  const achievementsRef = useRef<HTMLTextAreaElement>(null);
  const experiencesRef = useRef<HTMLTextAreaElement>(null);
  const growthRef = useRef<HTMLTextAreaElement>(null);
  const tomorrowRef = useRef<HTMLTextAreaElement>(null);

  // Handle cross-view jump to Journal
  useEffect(() => {
    if (pendingJournalDate) {
      setSubTab('journal');
      setJournalDate(pendingJournalDate);
      setPendingJournalDate(null);
    }
  }, [pendingJournalDate, setPendingJournalDate]);

  useEffect(() => {
    if (pendingJournalPromptField) {
      setSubTab('journal');
      setTimeout(() => {
        if (pendingJournalPromptField === 'achievements') achievementsRef.current?.focus();
        if (pendingJournalPromptField === 'experiences') experiencesRef.current?.focus();
        if (pendingJournalPromptField === 'growth_reflection') growthRef.current?.focus();
        if (pendingJournalPromptField === 'tomorrow_focus') tomorrowRef.current?.focus();
      }, 60);
      setPendingJournalPromptField(null);
    }
  }, [pendingJournalPromptField, setPendingJournalPromptField]);

  const sortedNotes = useMemo(() => {
    if (!dataset) return [];
    const q = noteSearch.trim().toLowerCase();
    return [...dataset.notes]
      .filter((n) => (noteCatFilter === 'All' ? true : n.category === noteCatFilter))
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.category.toLowerCase().includes(q)
      )
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updated_at.localeCompare(a.updated_at));
  }, [dataset, noteCatFilter, noteSearch]);

  const activeNote = useMemo(() => {
    if (!dataset) return null;
    if (selectedNoteId) {
      return dataset.notes.find((n) => n.id === selectedNoteId) ?? null;
    }
    return sortedNotes[0] ?? null;
  }, [dataset, selectedNoteId, sortedNotes]);

  // Sync note editor fields when activeNote changes
  useEffect(() => {
    if (activeNote) {
      setNoteTitle(activeNote.title);
      setNoteCategory(activeNote.category);
      setNoteContent(activeNote.content);
      setNoteSavedAt(activeNote.updated_at);
    } else {
      setNoteTitle('');
      setNoteCategory('General');
      setNoteContent('');
      setNoteSavedAt(null);
    }
  }, [activeNote?.id]);

  // Sync journal fields when date changes
  useEffect(() => {
    if (!dataset) return;
    const entry = dataset.journal_entries.find((j) => j.date === journalDate);
    setAchievements(entry?.achievements ?? '');
    setExperiences(entry?.experiences ?? '');
    setGrowthReflection(entry?.growth_reflection ?? '');
    setTomorrowFocus(entry?.tomorrow_focus ?? '');
    setMood(entry?.mood ?? 'good');
    setJournalStatus('saved');
  }, [dataset?.profiles.id, journalDate]);

  if (!dataset) return null;

  const scheduleNoteSave = (id: string, patch: Partial<Note>) => {
    if (noteSaveTimer.current) window.clearTimeout(noteSaveTimer.current);
    noteSaveTimer.current = window.setTimeout(() => {
      updateNote(id, patch, true);
      setNoteSavedAt(new Date().toISOString());
    }, 350);
  };

  const handleCreateNote = () => {
    const created = addNote({
      title: 'Untitled Note',
      content: '',
      category: noteCatFilter !== 'All' ? noteCatFilter : 'General',
      pinned: false,
    });
    setSelectedNoteId(created.id);
    setNoteTitle(created.title);
    setNoteCategory(created.category);
    setNoteContent('');
    setNoteSavedAt(created.updated_at);
  };

  const scheduleJournalSave = (next: {
    achievements: string;
    experiences: string;
    growth_reflection: string;
    tomorrow_focus: string;
    mood: JournalMood;
  }) => {
    setJournalStatus('saving');
    if (journalSaveTimer.current) window.clearTimeout(journalSaveTimer.current);
    journalSaveTimer.current = window.setTimeout(() => {
      upsertJournalEntry(journalDate, next, true);
      setJournalStatus('saved');
    }, 450);
  };

  const currentJournalEntry = dataset.journal_entries.find((j) => j.date === journalDate) ?? null;
  const recentJournalEntries = [...dataset.journal_entries]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 12);

  return (
    <div className="space-y-5">
      {/* Header & Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Notes & Personal Journal
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Capture structured ideas and daily reflections with automatic saving.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSubTab('notes')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              subTab === 'notes'
                ? 'bg-white dark:bg-[#11192C] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Notes
          </button>
          <button
            type="button"
            onClick={() => setSubTab('journal')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              subTab === 'journal'
                ? 'bg-white dark:bg-[#11192C] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Daily Journal
          </button>
        </div>
      </div>

      {subTab === 'notes' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Notes Sidebar List */}
          <div className="lg:col-span-4 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={noteSearch}
                    onChange={(e) => setNoteSearch(e.target.value)}
                    placeholder="Search notes..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/35"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCreateNote}
                  aria-label="New note"
                  className="p-2 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white transition-colors shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <select
                value={noteCatFilter}
                onChange={(e) => setNoteCatFilter(e.target.value)}
                aria-label="Filter notes by category"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none"
              >
                <option value="All">All Categories</option>
                {NOTE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
              {sortedNotes.length === 0 ? (
                <div className="px-5 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                  No notes yet. Click + to create one.
                </div>
              ) : (
                sortedNotes.map((n) => {
                  const isActive = activeNote?.id === n.id;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => setSelectedNoteId(n.id)}
                      className={`w-full text-left px-4 py-3.5 transition-colors ${
                        isActive
                          ? 'bg-[#EDE9FE]/55 dark:bg-[#6D28D9]/18'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {n.title || 'Untitled Note'}
                        </span>
                        {n.pinned && <Pin className="w-3.5 h-3.5 text-[#6D28D9] dark:text-[#A78BFA] shrink-0 mt-0.5" />}
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {n.content || 'Empty note'}
                      </p>
                      <div className="mt-1.5 text-[11px] text-slate-400 tabular-nums">
                        {n.category} · {formatTimestamp(n.updated_at)}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Note Editor */}
          <div className="lg:col-span-8 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 flex flex-col min-h-[520px]">
            {!activeNote ? (
              <div className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center">
                <FileText className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-3" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Select a note or create a new one
                </p>
                <button
                  type="button"
                  onClick={handleCreateNote}
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-medium"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Note
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <select
                      value={noteCategory}
                      onChange={(e) => {
                        const nextCat = e.target.value;
                        setNoteCategory(nextCat);
                        updateNote(activeNote.id, { category: nextCat }, true);
                      }}
                      className="px-2.5 py-1 text-xs font-medium rounded-lg bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none"
                    >
                      {NOTE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    {noteSavedAt && (
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        Saved {formatTimestamp(noteSavedAt)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => togglePinNote(activeNote.id)}
                      aria-label={activeNote.pinned ? 'Unpin note' : 'Pin note'}
                      title={activeNote.pinned ? 'Unpin note' : 'Pin note'}
                      className={`p-2 rounded-lg transition-colors ${
                        activeNote.pinned
                          ? 'bg-[#EDE9FE] dark:bg-[#6D28D9]/25 text-[#6D28D9] dark:text-[#A78BFA]'
                          : 'text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Pin className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteNoteTarget(activeNote)}
                      aria-label="Delete note"
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-5 sm:p-6 flex-1 flex flex-col gap-4">
                  <input
                    type="text"
                    value={noteTitle}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNoteTitle(val);
                      scheduleNoteSave(activeNote.id, { title: val });
                    }}
                    placeholder="Note title..."
                    className="w-full bg-transparent text-xl font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                  />
                  <textarea
                    value={noteContent}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNoteContent(val);
                      scheduleNoteSave(activeNote.id, { content: val });
                    }}
                    placeholder="Write freely — outlines, ideas, meeting takeaways, or checklists..."
                    className="flex-1 w-full min-h-[360px] bg-transparent text-sm leading-relaxed text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none resize-none"
                  />
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        /* Distraction-Free Personal Journal */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Past Entries Sidebar */}
          <div className="lg:col-span-3 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                Recent Entries
              </span>
              <button
                type="button"
                onClick={() => setJournalDate(todayStr)}
                className="text-xs font-medium text-[#6D28D9] dark:text-[#A78BFA] hover:underline"
              >
                Today
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[500px] overflow-y-auto">
              {recentJournalEntries.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  Start writing today’s reflection to build your archive.
                </div>
              ) : (
                recentJournalEntries.map((entry) => {
                  const selected = entry.date === journalDate;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => setJournalDate(entry.date)}
                      className={`w-full text-left px-4 py-3 transition-colors ${
                        selected
                          ? 'bg-[#EDE9FE]/55 dark:bg-[#6D28D9]/18'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-900 dark:text-white tabular-nums">
                        {formatShortDate(entry.date)}
                        {entry.date === todayStr ? ' · Today' : ''}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                        {entry.achievements || entry.experiences || entry.growth_reflection || 'Saved entry'}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Reflection Editor */}
          <div className="lg:col-span-9 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setJournalDate(addDays(journalDate, -1))}
                  aria-label="Previous day"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  {parseISODate(journalDate).toLocaleDateString(undefined, {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
                <button
                  type="button"
                  disabled={journalDate >= todayStr}
                  onClick={() => setJournalDate(addDays(journalDate, 1))}
                  aria-label="Next day"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  {journalStatus === 'saving' ? (
                    'Saving...'
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      Auto-saved
                    </>
                  )}
                </span>
                {currentJournalEntry && (
                  <button
                    type="button"
                    onClick={() => setDeleteJournalId(currentJournalEntry.id)}
                    aria-label="Delete entry"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              {/* Mood selector */}
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  Overall Energy & Mindset
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {MOOD_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setMood(opt.value);
                        scheduleJournalSave({
                          achievements,
                          experiences,
                          growth_reflection: growthReflection,
                          tomorrow_focus: tomorrowFocus,
                          mood: opt.value,
                        });
                      }}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        mood === opt.value
                          ? 'bg-[#EDE9FE] dark:bg-[#6D28D9]/25 border-[#6D28D9] text-[#5B21B6] dark:text-[#DDD6FE]'
                          : 'bg-transparent border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                    Achievements & Wins
                  </label>
                  <textarea
                    ref={achievementsRef}
                    rows={3}
                    value={achievements}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAchievements(val);
                      scheduleJournalSave({
                        achievements: val,
                        experiences,
                        growth_reflection: growthReflection,
                        tomorrow_focus: tomorrowFocus,
                        mood,
                      });
                    }}
                    placeholder="What meaningful progress did you make today?"
                    className="w-full px-4 py-3 text-sm leading-relaxed rounded-xl bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/35 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                    Experiences & Key Moments
                  </label>
                  <textarea
                    ref={experiencesRef}
                    rows={3}
                    value={experiences}
                    onChange={(e) => {
                      const val = e.target.value;
                      setExperiences(val);
                      scheduleJournalSave({
                        achievements,
                        experiences: val,
                        growth_reflection: growthReflection,
                        tomorrow_focus: tomorrowFocus,
                        mood,
                      });
                    }}
                    placeholder="What energized you, and what slowed you down?"
                    className="w-full px-4 py-3 text-sm leading-relaxed rounded-xl bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/35 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                    Personal Growth & Lessons
                  </label>
                  <textarea
                    ref={growthRef}
                    rows={3}
                    value={growthReflection}
                    onChange={(e) => {
                      const val = e.target.value;
                      setGrowthReflection(val);
                      scheduleJournalSave({
                        achievements,
                        experiences,
                        growth_reflection: val,
                        tomorrow_focus: tomorrowFocus,
                        mood,
                      });
                    }}
                    placeholder="What insight or adjustment will make tomorrow better?"
                    className="w-full px-4 py-3 text-sm leading-relaxed rounded-xl bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/35 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
                    Primary Focus for Tomorrow
                  </label>
                  <textarea
                    ref={tomorrowRef}
                    rows={2}
                    value={tomorrowFocus}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTomorrowFocus(val);
                      scheduleJournalSave({
                        achievements,
                        experiences,
                        growth_reflection: growthReflection,
                        tomorrow_focus: val,
                        mood,
                      });
                    }}
                    placeholder="Define your single most important priority for tomorrow..."
                    className="w-full px-4 py-3 text-sm leading-relaxed rounded-xl bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/35 resize-none"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteNoteTarget)}
        onClose={() => setDeleteNoteTarget(null)}
        onConfirm={() => {
          if (deleteNoteTarget) {
            deleteNote(deleteNoteTarget.id);
            if (selectedNoteId === deleteNoteTarget.id) setSelectedNoteId(null);
          }
        }}
        title="Delete note"
        message={`Permanently delete “${deleteNoteTarget?.title || 'Untitled Note'}”?`}
      />

      <ConfirmDialog
        open={Boolean(deleteJournalId)}
        onClose={() => setDeleteJournalId(null)}
        onConfirm={() => {
          if (deleteJournalId) {
            deleteJournalEntry(deleteJournalId);
            setAchievements('');
            setExperiences('');
            setGrowthReflection('');
            setTomorrowFocus('');
          }
        }}
        title="Delete journal entry"
        message={`Delete your reflection entry for ${formatShortDate(journalDate)}?`}
      />
    </div>
  );
};
