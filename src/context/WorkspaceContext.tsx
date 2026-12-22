import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type {
  AppRoute,
  CalendarEvent,
  FocusMode,
  FocusSession,
  Goal,
  GoalMilestone,
  GoalStatus,
  Habit,
  JournalEntry,
  Note,
  NotificationItem,
  Profile,
  Task,
  ThemePreference,
  UserPreferences,
  WorkspaceDataset,
} from '../types/schema';
import { storageService } from '../services/storage';
import { buildEmptyDataset, buildStarterDataset, createId } from '../data/starterData';
import { getNextRecurrenceDate, toISODate } from '../utils/dates';
import { useToast } from './ToastContext';

interface WorkspaceContextValue {
  profiles: Profile[];
  dataset: WorkspaceDataset | null;
  activeRoute: AppRoute;
  setActiveRoute: (route: AppRoute) => void;
  resolvedTheme: 'light' | 'dark';
  toggleTheme: () => void;
  setTheme: (theme: ThemePreference) => void;

  // Profile & Auth
  enterWorkspace: (params: {
    fullName: string;
    displayName: string;
    email?: string;
    objectives: string[];
    workingHoursStart: string;
    workingHoursEnd: string;
    timezone: string;
    theme: ThemePreference;
    includeStarterData: boolean;
  }) => void;
  switchProfile: (profileId: string) => void;
  signOutToWelcome: () => void;
  deleteProfile: (profileId: string) => void;
  updateProfile: (patch: Partial<Profile>) => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  loadStarterDataIntoCurrent: () => void;
  clearWorkspaceData: () => void;
  exportData: () => string;
  importData: (rawJson: string) => boolean;

  // Tasks
  addTask: (task: Omit<Task, 'id' | 'profile_id' | 'created_at' | 'updated_at' | 'completed' | 'completed_at'>) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  toggleTaskCompletion: (id: string) => void;
  deleteTask: (id: string) => void;

  // Goals & Milestones
  addGoal: (goal: Omit<Goal, 'id' | 'profile_id' | 'created_at' | 'updated_at'>) => Goal;
  updateGoal: (id: string, patch: Partial<Goal>) => void;
  setGoalStatus: (id: string, status: GoalStatus) => void;
  deleteGoal: (id: string) => void;
  addMilestone: (goalId: string, title: string, dueDate?: string | null) => void;
  updateMilestone: (id: string, patch: Partial<GoalMilestone>) => void;
  toggleMilestone: (id: string) => void;
  deleteMilestone: (id: string) => void;

  // Habits
  addHabit: (habit: Omit<Habit, 'id' | 'profile_id' | 'created_at' | 'updated_at' | 'archived'>) => Habit;
  updateHabit: (id: string, patch: Partial<Habit>) => void;
  deleteHabit: (id: string) => void;
  toggleHabitCompletion: (habitId: string, dateStr?: string) => void;

  // Calendar Events
  addEvent: (event: Omit<CalendarEvent, 'id' | 'profile_id' | 'created_at' | 'updated_at'>) => CalendarEvent;
  updateEvent: (id: string, patch: Partial<CalendarEvent>) => void;
  deleteEvent: (id: string) => void;

  // Notes
  addNote: (note: Omit<Note, 'id' | 'profile_id' | 'created_at' | 'updated_at'>) => Note;
  updateNote: (id: string, patch: Partial<Note>, silent?: boolean) => void;
  deleteNote: (id: string) => void;
  togglePinNote: (id: string) => void;

  // Journal
  upsertJournalEntry: (dateStr: string, patch: Partial<Omit<JournalEntry, 'id' | 'profile_id' | 'date' | 'created_at' | 'updated_at'>>, silent?: boolean) => void;
  deleteJournalEntry: (id: string) => void;

  // Focus Sessions
  logFocusSession: (mode: FocusMode, durationMinutes: number, linkedTaskId: string | null) => FocusSession;

  // Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  dismissNotification: (id: string) => void;
  addNotification: (item: Omit<NotificationItem, 'id' | 'profile_id' | 'created_at' | 'read'>) => void;

  // Growth
  toggleFavoriteQuote: (quoteId: string) => void;

  // Cross-view shortcut for Journal focus
  pendingJournalDate: string | null;
  setPendingJournalDate: (date: string | null) => void;
  pendingJournalPromptField: 'achievements' | 'experiences' | 'growth_reflection' | 'tomorrow_focus' | null;
  setPendingJournalPromptField: (field: 'achievements' | 'experiences' | 'growth_reflection' | 'tomorrow_focus' | null) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { showToast } = useToast();
  const [profiles, setProfiles] = useState<Profile[]>(() => storageService.getProfiles());
  const [dataset, setDataset] = useState<WorkspaceDataset | null>(() => {
    const activeId = storageService.getActiveProfileId();
    if (!activeId) return null;
    return storageService.loadDataset(activeId);
  });
  const [activeRoute, setActiveRoute] = useState<AppRoute>('dashboard');
  const [pendingJournalDate, setPendingJournalDate] = useState<string | null>(null);
  const [pendingJournalPromptField, setPendingJournalPromptField] = useState<
    'achievements' | 'experiences' | 'growth_reflection' | 'tomorrow_focus' | null
  >(null);
  const [preAuthTheme, setPreAuthTheme] = useState<ThemePreference>('light');

  const themePref = dataset?.user_preferences.theme ?? preAuthTheme;
  const resolvedTheme: 'light' | 'dark' = useMemo(() => {
    if (themePref === 'system') return getSystemTheme();
    return themePref;
  }, [themePref]);

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [resolvedTheme]);

  // Persist helper
  const commit = useCallback((updater: (prev: WorkspaceDataset) => WorkspaceDataset) => {
    setDataset((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      storageService.saveDataset(next);
      setProfiles(storageService.getProfiles());
      return next;
    });
  }, []);

  const setTheme = useCallback((theme: ThemePreference) => {
    if (!dataset) {
      setPreAuthTheme(theme);
      return;
    }
    commit((prev) => ({
      ...prev,
      user_preferences: {
        ...prev.user_preferences,
        theme,
        updated_at: new Date().toISOString(),
      },
    }));
  }, [commit, dataset]);

  const toggleTheme = useCallback(() => {
    const nextTheme: ThemePreference = resolvedTheme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
  }, [resolvedTheme, setTheme]);

  const enterWorkspace = useCallback(
    (params: {
      fullName: string;
      displayName: string;
      email?: string;
      objectives: string[];
      workingHoursStart: string;
      workingHoursEnd: string;
      timezone: string;
      theme: ThemePreference;
      includeStarterData: boolean;
    }) => {
      const created = storageService.createWorkspace(params);
      setDataset(created);
      setProfiles(storageService.getProfiles());
      setActiveRoute('dashboard');
      showToast(`Welcome to PLANOVA, ${created.profiles.display_name}.`);
    },
    [showToast]
  );

  const switchProfile = useCallback((profileId: string) => {
    const loaded = storageService.loadDataset(profileId);
    if (loaded) {
      storageService.setActiveProfileId(profileId);
      setDataset(loaded);
      setActiveRoute('dashboard');
      showToast(`Switched to ${loaded.profiles.display_name}’s workspace.`);
    }
  }, [showToast]);

  const signOutToWelcome = useCallback(() => {
    storageService.setActiveProfileId(null);
    setDataset(null);
    setActiveRoute('dashboard');
  }, []);

  const deleteProfile = useCallback((profileId: string) => {
    storageService.deleteProfile(profileId);
    const remaining = storageService.getProfiles();
    setProfiles(remaining);
    if (dataset?.profiles.id === profileId) {
      setDataset(null);
    }
    showToast('Profile removed.', 'info');
  }, [dataset?.profiles.id, showToast]);

  const updateProfile = useCallback((patch: Partial<Profile>) => {
    commit((prev) => ({
      ...prev,
      profiles: {
        ...prev.profiles,
        ...patch,
        updated_at: new Date().toISOString(),
      },
    }));
    showToast('Profile updated.');
  }, [commit, showToast]);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    commit((prev) => ({
      ...prev,
      user_preferences: {
        ...prev.user_preferences,
        ...patch,
        updated_at: new Date().toISOString(),
      },
    }));
    showToast('Preferences saved.');
  }, [commit, showToast]);

  const loadStarterDataIntoCurrent = useCallback(() => {
    commit((prev) => buildStarterDataset(prev.profiles, prev.user_preferences));
    showToast('Starter data loaded into your workspace.');
  }, [commit, showToast]);

  const clearWorkspaceData = useCallback(() => {
    commit((prev) => buildEmptyDataset(prev.profiles, prev.user_preferences));
    showToast('Workspace reset to a clean slate.', 'info');
  }, [commit, showToast]);

  const exportData = useCallback((): string => {
    if (!dataset) return '';
    return storageService.exportDatasetJSON(dataset);
  }, [dataset]);

  const importData = useCallback((rawJson: string): boolean => {
    if (!dataset) return false;
    const imported = storageService.importDatasetJSON(rawJson, dataset.profiles.id);
    if (!imported) {
      showToast('Invalid backup file format.', 'error');
      return false;
    }
    setDataset(imported);
    setProfiles(storageService.getProfiles());
    showToast('Workspace backup imported successfully.');
    return true;
  }, [dataset, showToast]);

  // --- TASKS ---
  const addTask = useCallback<WorkspaceContextValue['addTask']>((input) => {
    const now = new Date().toISOString();
    const newTask: Task = {
      ...input,
      id: createId('task'),
      profile_id: dataset?.profiles.id ?? 'local',
      completed: false,
      completed_at: null,
      created_at: now,
      updated_at: now,
    };
    commit((prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }));
    showToast('Task added.');
    return newTask;
  }, [commit, dataset?.profiles.id, showToast]);

  const updateTask = useCallback((id: string, patch: Partial<Task>) => {
    commit((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id ? { ...t, ...patch, updated_at: new Date().toISOString() } : t
      ),
    }));
    showToast('Task updated.');
  }, [commit, showToast]);

  const toggleTaskCompletion = useCallback((id: string) => {
    let message = 'Task updated.';
    commit((prev) => {
      const target = prev.tasks.find((t) => t.id === id);
      if (!target) return prev;
      const nowISO = new Date().toISOString();
      const willComplete = !target.completed;
      const updatedTasks = prev.tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: willComplete,
              completed_at: willComplete ? nowISO : null,
              updated_at: nowISO,
            }
          : t
      );

      if (willComplete) {
        message = 'Task completed.';
        if (target.recurrence !== 'none') {
          const nextDate = getNextRecurrenceDate(target.due_date, target.recurrence);
          if (nextDate) {
            const existsNext = updatedTasks.some(
              (t) => !t.completed && t.title === target.title && t.due_date === nextDate
            );
            if (!existsNext) {
              updatedTasks.unshift({
                ...target,
                id: createId('task'),
                due_date: nextDate,
                completed: false,
                completed_at: null,
                created_at: nowISO,
                updated_at: nowISO,
              });
              message = 'Task completed. Next recurring occurrence scheduled.';
            }
          }
        }
      } else {
        message = 'Task reopened.';
      }

      return { ...prev, tasks: updatedTasks };
    });
    showToast(message);
  }, [commit, showToast]);

  const deleteTask = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
    showToast('Task deleted.', 'info');
  }, [commit, showToast]);

  // --- GOALS & MILESTONES ---
  const addGoal = useCallback<WorkspaceContextValue['addGoal']>((input) => {
    const now = new Date().toISOString();
    const newGoal: Goal = {
      ...input,
      id: createId('goal'),
      profile_id: dataset?.profiles.id ?? 'local',
      created_at: now,
      updated_at: now,
    };
    commit((prev) => ({ ...prev, goals: [newGoal, ...prev.goals] }));
    showToast('Goal created.');
    return newGoal;
  }, [commit, dataset?.profiles.id, showToast]);

  const updateGoal = useCallback((id: string, patch: Partial<Goal>) => {
    commit((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === id ? { ...g, ...patch, updated_at: new Date().toISOString() } : g
      ),
    }));
    showToast('Goal updated.');
  }, [commit, showToast]);

  const setGoalStatus = useCallback((id: string, status: GoalStatus) => {
    commit((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === id ? { ...g, status, updated_at: new Date().toISOString() } : g
      ),
    }));
    const labels: Record<GoalStatus, string> = {
      active: 'Goal resumed.',
      paused: 'Goal paused.',
      completed: 'Goal marked completed.',
      archived: 'Goal archived.',
    };
    showToast(labels[status], status === 'completed' ? 'success' : 'info');
  }, [commit, showToast]);

  const deleteGoal = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
      goal_milestones: prev.goal_milestones.filter((m) => m.goal_id !== id),
      tasks: prev.tasks.map((t) => (t.goal_id === id ? { ...t, goal_id: null } : t)),
    }));
    showToast('Goal deleted.', 'info');
  }, [commit, showToast]);

  const addMilestone = useCallback((goalId: string, title: string, dueDate: string | null = null) => {
    commit((prev) => {
      const existing = prev.goal_milestones.filter((m) => m.goal_id === goalId);
      const ms: GoalMilestone = {
        id: createId('ms'),
        profile_id: prev.profiles.id,
        goal_id: goalId,
        title: title.trim(),
        due_date: dueDate,
        completed: false,
        completed_at: null,
        sort_order: existing.length,
        created_at: new Date().toISOString(),
      };
      return {
        ...prev,
        goal_milestones: [...prev.goal_milestones, ms],
      };
    });
    showToast('Milestone added.');
  }, [commit, showToast]);

  const updateMilestone = useCallback((id: string, patch: Partial<GoalMilestone>) => {
    commit((prev) => ({
      ...prev,
      goal_milestones: prev.goal_milestones.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  }, [commit]);

  const toggleMilestone = useCallback((id: string) => {
    let completedAll = false;
    commit((prev) => {
      const target = prev.goal_milestones.find((m) => m.id === id);
      if (!target) return prev;
      const nowISO = new Date().toISOString();
      const nextCompleted = !target.completed;
      const updatedMs = prev.goal_milestones.map((m) =>
        m.id === id ? { ...m, completed: nextCompleted, completed_at: nextCompleted ? nowISO : null } : m
      );
      const siblingMs = updatedMs.filter((m) => m.goal_id === target.goal_id);
      completedAll = siblingMs.length > 0 && siblingMs.every((m) => m.completed);
      return {
        ...prev,
        goal_milestones: updatedMs,
        goals: prev.goals.map((g) => {
          if (g.id !== target.goal_id) return g;
          if (completedAll && g.status === 'active') {
            return { ...g, status: 'completed', updated_at: nowISO };
          }
          if (!nextCompleted && g.status === 'completed') {
            return { ...g, status: 'active', updated_at: nowISO };
          }
          return g;
        }),
      };
    });
    showToast(completedAll ? 'All milestones reached — goal completed!' : 'Milestone updated.');
  }, [commit, showToast]);

  const deleteMilestone = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      goal_milestones: prev.goal_milestones.filter((m) => m.id !== id),
    }));
    showToast('Milestone removed.', 'info');
  }, [commit, showToast]);

  // --- HABITS ---
  const addHabit = useCallback<WorkspaceContextValue['addHabit']>((input) => {
    const now = new Date().toISOString();
    const habit: Habit = {
      ...input,
      id: createId('habit'),
      profile_id: dataset?.profiles.id ?? 'local',
      archived: false,
      created_at: now,
      updated_at: now,
    };
    commit((prev) => ({ ...prev, habits: [...prev.habits, habit] }));
    showToast('Habit created.');
    return habit;
  }, [commit, dataset?.profiles.id, showToast]);

  const updateHabit = useCallback((id: string, patch: Partial<Habit>) => {
    commit((prev) => ({
      ...prev,
      habits: prev.habits.map((h) =>
        h.id === id ? { ...h, ...patch, updated_at: new Date().toISOString() } : h
      ),
    }));
    showToast('Habit updated.');
  }, [commit, showToast]);

  const deleteHabit = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== id),
      habit_completions: prev.habit_completions.filter((c) => c.habit_id !== id),
    }));
    showToast('Habit deleted.', 'info');
  }, [commit, showToast]);

  const toggleHabitCompletion = useCallback((habitId: string, dateStr: string = toISODate()) => {
    let checked = false;
    commit((prev) => {
      const exists = prev.habit_completions.find(
        (c) => c.habit_id === habitId && c.date === dateStr
      );
      if (exists) {
        checked = false;
        return {
          ...prev,
          habit_completions: prev.habit_completions.filter((c) => c.id !== exists.id),
        };
      } else {
        checked = true;
        return {
          ...prev,
          habit_completions: [
            ...prev.habit_completions,
            {
              id: createId('hc'),
              profile_id: prev.profiles.id,
              habit_id: habitId,
              date: dateStr,
              completed_at: new Date().toISOString(),
            },
          ],
        };
      }
    });
    if (dateStr === toISODate()) {
      showToast(checked ? 'Habit checked in.' : 'Check-in removed.', checked ? 'success' : 'info');
    }
  }, [commit, showToast]);

  // --- CALENDAR EVENTS ---
  const addEvent = useCallback<WorkspaceContextValue['addEvent']>((input) => {
    const now = new Date().toISOString();
    const ev: CalendarEvent = {
      ...input,
      id: createId('ev'),
      profile_id: dataset?.profiles.id ?? 'local',
      created_at: now,
      updated_at: now,
    };
    commit((prev) => ({ ...prev, calendar_events: [...prev.calendar_events, ev] }));
    showToast('Event scheduled.');
    return ev;
  }, [commit, dataset?.profiles.id, showToast]);

  const updateEvent = useCallback((id: string, patch: Partial<CalendarEvent>) => {
    commit((prev) => ({
      ...prev,
      calendar_events: prev.calendar_events.map((e) =>
        e.id === id ? { ...e, ...patch, updated_at: new Date().toISOString() } : e
      ),
    }));
    showToast('Event updated.');
  }, [commit, showToast]);

  const deleteEvent = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      calendar_events: prev.calendar_events.filter((e) => e.id !== id),
    }));
    showToast('Event removed.', 'info');
  }, [commit, showToast]);

  // --- NOTES ---
  const addNote = useCallback<WorkspaceContextValue['addNote']>((input) => {
    const now = new Date().toISOString();
    const note: Note = {
      ...input,
      id: createId('note'),
      profile_id: dataset?.profiles.id ?? 'local',
      created_at: now,
      updated_at: now,
    };
    commit((prev) => ({ ...prev, notes: [note, ...prev.notes] }));
    showToast('Note created.');
    return note;
  }, [commit, dataset?.profiles.id, showToast]);

  const updateNote = useCallback((id: string, patch: Partial<Note>, silent = false) => {
    commit((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === id ? { ...n, ...patch, updated_at: new Date().toISOString() } : n
      ),
    }));
    if (!silent) showToast('Note saved.');
  }, [commit, showToast]);

  const deleteNote = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
    showToast('Note deleted.', 'info');
  }, [commit, showToast]);

  const togglePinNote = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === id ? { ...n, pinned: !n.pinned, updated_at: new Date().toISOString() } : n
      ),
    }));
  }, [commit]);

  // --- JOURNAL ---
  const upsertJournalEntry = useCallback<WorkspaceContextValue['upsertJournalEntry']>(
    (dateStr, patch, silent = true) => {
      commit((prev) => {
        const existing = prev.journal_entries.find((j) => j.date === dateStr);
        const now = new Date().toISOString();
        if (existing) {
          return {
            ...prev,
            journal_entries: prev.journal_entries.map((j) =>
              j.date === dateStr ? { ...j, ...patch, updated_at: now } : j
            ),
          };
        }
        const entry: JournalEntry = {
          id: createId('jr'),
          profile_id: prev.profiles.id,
          date: dateStr,
          achievements: patch.achievements ?? '',
          experiences: patch.experiences ?? '',
          growth_reflection: patch.growth_reflection ?? '',
          tomorrow_focus: patch.tomorrow_focus ?? '',
          mood: patch.mood ?? 'good',
          created_at: now,
          updated_at: now,
        };
        return {
          ...prev,
          journal_entries: [entry, ...prev.journal_entries],
        };
      });
      if (!silent) showToast('Journal entry saved.');
    },
    [commit, showToast]
  );

  const deleteJournalEntry = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      journal_entries: prev.journal_entries.filter((j) => j.id !== id),
    }));
    showToast('Journal entry deleted.', 'info');
  }, [commit, showToast]);

  // --- FOCUS SESSIONS ---
  const logFocusSession = useCallback<WorkspaceContextValue['logFocusSession']>(
    (mode, durationMinutes, linkedTaskId) => {
      const now = new Date().toISOString();
      const linkedTask = dataset?.tasks.find((t) => t.id === linkedTaskId) ?? null;
      const session: FocusSession = {
        id: createId('fs'),
        profile_id: dataset?.profiles.id ?? 'local',
        mode,
        duration_minutes: durationMinutes,
        linked_task_id: linkedTask?.id ?? null,
        linked_task_title: linkedTask?.title ?? null,
        completed_at: now,
        date: toISODate(),
      };
      commit((prev) => ({
        ...prev,
        focus_sessions: [session, ...prev.focus_sessions],
      }));
      return session;
    },
    [commit, dataset?.profiles.id, dataset?.tasks]
  );

  // --- NOTIFICATIONS ---
  const markNotificationRead = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, [commit]);

  const markAllNotificationsRead = useCallback(() => {
    commit((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    showToast('All notifications marked read.', 'info');
  }, [commit, showToast]);

  const dismissNotification = useCallback((id: string) => {
    commit((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => n.id !== id),
    }));
  }, [commit]);

  const addNotification = useCallback<WorkspaceContextValue['addNotification']>((item) => {
    commit((prev) => ({
      ...prev,
      notifications: [
        {
          ...item,
          id: createId('notif'),
          profile_id: prev.profiles.id,
          read: false,
          created_at: new Date().toISOString(),
        },
        ...prev.notifications,
      ],
    }));
  }, [commit]);

  // --- FAVORITE QUOTES ---
  const toggleFavoriteQuote = useCallback((quoteId: string) => {
    let added = false;
    commit((prev) => {
      const current = prev.user_preferences.favorite_quote_ids ?? [];
      added = !current.includes(quoteId);
      const nextFavs = added ? [...current, quoteId] : current.filter((id) => id !== quoteId);
      return {
        ...prev,
        user_preferences: {
          ...prev.user_preferences,
          favorite_quote_ids: nextFavs,
          updated_at: new Date().toISOString(),
        },
      };
    });
    showToast(added ? 'Quote saved to favorites.' : 'Quote removed from favorites.', 'info');
  }, [commit, showToast]);

  const value: WorkspaceContextValue = {
    profiles,
    dataset,
    activeRoute,
    setActiveRoute,
    resolvedTheme,
    toggleTheme,
    setTheme,
    enterWorkspace,
    switchProfile,
    signOutToWelcome,
    deleteProfile,
    updateProfile,
    updatePreferences,
    loadStarterDataIntoCurrent,
    clearWorkspaceData,
    exportData,
    importData,
    addTask,
    updateTask,
    toggleTaskCompletion,
    deleteTask,
    addGoal,
    updateGoal,
    setGoalStatus,
    deleteGoal,
    addMilestone,
    updateMilestone,
    toggleMilestone,
    deleteMilestone,
    addHabit,
    updateHabit,
    deleteHabit,
    toggleHabitCompletion,
    addEvent,
    updateEvent,
    deleteEvent,
    addNote,
    updateNote,
    deleteNote,
    togglePinNote,
    upsertJournalEntry,
    deleteJournalEntry,
    logFocusSession,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    addNotification,
    toggleFavoriteQuote,
    pendingJournalDate,
    setPendingJournalDate,
    pendingJournalPromptField,
    setPendingJournalPromptField,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider');
  return ctx;
}
