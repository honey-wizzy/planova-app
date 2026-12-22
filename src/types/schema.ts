// Relational schema types designed for seamless future migration to Supabase / PostgreSQL

export type ThemePreference = 'light' | 'dark' | 'system';

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type TaskCategory =
  | 'Personal'
  | 'Academic'
  | 'Professional'
  | 'Business'
  | 'Health & Fitness'
  | 'Projects'
  | 'Other';

export type TaskRecurrence = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly';

export type GoalHorizon = 'short-term' | 'long-term';

export type GoalTimeframe =
  | 'Daily'
  | 'Weekly'
  | 'Monthly'
  | 'Quarterly'
  | 'Annual'
  | 'Life'
  | 'Academic'
  | 'Career'
  | 'Business';

export type GoalStatus = 'active' | 'paused' | 'completed' | 'archived';

export type HabitFrequency = 'daily' | 'weekdays' | 'weekends' | 'custom';

export type EventCategory =
  | 'Work'
  | 'Personal'
  | 'Health'
  | 'Learning'
  | 'Meeting'
  | 'Other';

export type FocusMode = 'focus' | 'short_break' | 'long_break' | 'custom';

export type JournalMood = 'great' | 'good' | 'steady' | 'tired' | 'reflective';

export type AppRoute =
  | 'dashboard'
  | 'tasks'
  | 'goals'
  | 'habits'
  | 'focus'
  | 'calendar'
  | 'notes'
  | 'analytics'
  | 'growth'
  | 'settings';

export interface Profile {
  id: string;
  full_name: string;
  display_name: string;
  email: string;
  objectives: string[];
  working_hours_start: string; // e.g., "09:00"
  working_hours_end: string;   // e.g., "17:00"
  timezone: string;
  created_at: string;
  updated_at: string;
}

export interface UserPreferences {
  profile_id: string;
  theme: ThemePreference;
  sidebar_collapsed: boolean;
  default_focus_minutes: number;
  default_short_break_minutes: number;
  default_long_break_minutes: number;
  sound_enabled: boolean;
  favorite_quote_ids: string[];
  starter_data_dismissed: boolean;
  updated_at: string;
}

export interface Task {
  id: string;
  profile_id: string;
  title: string;
  description: string;
  due_date: string; // YYYY-MM-DD
  due_time: string | null; // HH:mm or null
  priority: TaskPriority;
  category: TaskCategory;
  notes: string;
  recurrence: TaskRecurrence;
  completed: boolean;
  completed_at: string | null;
  goal_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Goal {
  id: string;
  profile_id: string;
  title: string;
  description: string;
  horizon: GoalHorizon;
  timeframe: GoalTimeframe;
  category: TaskCategory;
  target_date: string; // YYYY-MM-DD
  status: GoalStatus;
  created_at: string;
  updated_at: string;
}

export interface GoalMilestone {
  id: string;
  profile_id: string;
  goal_id: string;
  title: string;
  due_date: string | null;
  completed: boolean;
  completed_at: string | null;
  sort_order: number;
  created_at: string;
}

export interface Habit {
  id: string;
  profile_id: string;
  name: string;
  description: string;
  category: TaskCategory;
  frequency: HabitFrequency;
  target_days_per_week: number;
  reminder_time: string | null;
  color: string;
  archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface HabitCompletion {
  id: string;
  profile_id: string;
  habit_id: string;
  date: string; // YYYY-MM-DD
  completed_at: string;
}

export interface CalendarEvent {
  id: string;
  profile_id: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  start_time: string; // HH:mm
  end_time: string;   // HH:mm
  category: EventCategory;
  location: string;
  created_at: string;
  updated_at: string;
}

export interface Note {
  id: string;
  profile_id: string;
  title: string;
  content: string;
  category: string;
  pinned: boolean;
  created_at: string;
  updated_at: string;
}

export interface JournalEntry {
  id: string;
  profile_id: string;
  date: string; // YYYY-MM-DD (unique per profile)
  achievements: string;
  experiences: string;
  growth_reflection: string;
  tomorrow_focus: string;
  mood: JournalMood;
  created_at: string;
  updated_at: string;
}

export interface NotificationItem {
  id: string;
  profile_id: string;
  title: string;
  message: string;
  type: 'info' | 'task' | 'goal' | 'habit' | 'focus';
  read: boolean;
  action_route: AppRoute | null;
  created_at: string;
}

export interface FocusSession {
  id: string;
  profile_id: string;
  mode: FocusMode;
  duration_minutes: number;
  linked_task_id: string | null;
  linked_task_title: string | null;
  completed_at: string;
  date: string; // YYYY-MM-DD
}

export interface WorkspaceDataset {
  profiles: Profile;
  user_preferences: UserPreferences;
  tasks: Task[];
  goals: Goal[];
  goal_milestones: GoalMilestone[];
  habits: Habit[];
  habit_completions: HabitCompletion[];
  calendar_events: CalendarEvent[];
  notes: Note[];
  journal_entries: JournalEntry[];
  notifications: NotificationItem[];
  focus_sessions: FocusSession[];
}

export interface QuoteItem {
  id: string;
  text: string;
  author: string;
  theme: 'Discipline' | 'Focus' | 'Growth' | 'Clarity' | 'Resilience';
}
