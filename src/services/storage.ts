import type {
  Profile,
  ThemePreference,
  UserPreferences,
  WorkspaceDataset,
} from '../types/schema';
import {
  buildEmptyDataset,
  buildStarterDataset,
  createId,
} from '../data/starterData';

const USERS_KEY = 'planova_v1_profiles';
const ACTIVE_PROFILE_KEY = 'planova_v1_active_profile';
const DATA_PREFIX = 'planova_v1_data_';

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export const storageService = {
  getProfiles(): Profile[] {
    return safeParse<Profile[]>(localStorage.getItem(USERS_KEY)) ?? [];
  },

  saveProfiles(profiles: Profile[]): void {
    localStorage.setItem(USERS_KEY, JSON.stringify(profiles));
  },

  getActiveProfileId(): string | null {
    return localStorage.getItem(ACTIVE_PROFILE_KEY);
  },

  setActiveProfileId(profileId: string | null): void {
    if (profileId) {
      localStorage.setItem(ACTIVE_PROFILE_KEY, profileId);
    } else {
      localStorage.removeItem(ACTIVE_PROFILE_KEY);
    }
  },

  loadDataset(profileId: string): WorkspaceDataset | null {
    return safeParse<WorkspaceDataset>(localStorage.getItem(`${DATA_PREFIX}${profileId}`));
  },

  saveDataset(dataset: WorkspaceDataset): void {
    const pid = dataset.profiles.id;
    localStorage.setItem(`${DATA_PREFIX}${pid}`, JSON.stringify(dataset));

    // Keep profile registry in sync
    const existing = this.getProfiles();
    const idx = existing.findIndex((p) => p.id === pid);
    if (idx >= 0) {
      existing[idx] = dataset.profiles;
      this.saveProfiles(existing);
    } else {
      this.saveProfiles([...existing, dataset.profiles]);
    }
  },

  deleteProfile(profileId: string): void {
    localStorage.removeItem(`${DATA_PREFIX}${profileId}`);
    const remaining = this.getProfiles().filter((p) => p.id !== profileId);
    this.saveProfiles(remaining);
    if (this.getActiveProfileId() === profileId) {
      this.setActiveProfileId(null);
    }
  },

  createWorkspace(params: {
    fullName: string;
    displayName: string;
    email?: string;
    objectives: string[];
    workingHoursStart: string;
    workingHoursEnd: string;
    timezone: string;
    theme: ThemePreference;
    includeStarterData: boolean;
  }): WorkspaceDataset {
    const now = new Date().toISOString();
    const id = createId('usr');
    const profile: Profile = {
      id,
      full_name: params.fullName.trim() || 'Alex Morgan',
      display_name: params.displayName.trim() || params.fullName.trim().split(' ')[0] || 'Alex',
      email: params.email?.trim() || 'workspace@planova.local',
      objectives: params.objectives.length > 0 ? params.objectives : ['Daily Planning', 'Focus & Deep Work'],
      working_hours_start: params.workingHoursStart || '09:00',
      working_hours_end: params.workingHoursEnd || '17:00',
      timezone: params.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      created_at: now,
      updated_at: now,
    };

    const preferences: UserPreferences = {
      profile_id: id,
      theme: params.theme,
      sidebar_collapsed: false,
      default_focus_minutes: 25,
      default_short_break_minutes: 5,
      default_long_break_minutes: 15,
      sound_enabled: true,
      favorite_quote_ids: ['q1', 'q2'],
      starter_data_dismissed: false,
      updated_at: now,
    };

    const dataset = params.includeStarterData
      ? buildStarterDataset(profile, preferences)
      : buildEmptyDataset(profile, preferences);

    this.saveDataset(dataset);
    this.setActiveProfileId(id);
    return dataset;
  },

  exportDatasetJSON(dataset: WorkspaceDataset): string {
    return JSON.stringify(
      {
        schema: 'planova_v1',
        exported_at: new Date().toISOString(),
        data: dataset,
      },
      null,
      2
    );
  },

  importDatasetJSON(rawJson: string, targetProfileId: string): WorkspaceDataset | null {
    try {
      const parsed = JSON.parse(rawJson);
      const candidate: WorkspaceDataset | undefined = parsed?.data ?? parsed;
      if (
        !candidate ||
        !candidate.profiles ||
        !Array.isArray(candidate.tasks) ||
        !Array.isArray(candidate.goals) ||
        !Array.isArray(candidate.habits)
      ) {
        return null;
      }
      const normalized: WorkspaceDataset = {
        ...candidate,
        profiles: {
          ...candidate.profiles,
          id: targetProfileId,
          updated_at: new Date().toISOString(),
        },
        user_preferences: {
          ...candidate.user_preferences,
          profile_id: targetProfileId,
          updated_at: new Date().toISOString(),
        },
        tasks: candidate.tasks.map((t) => ({ ...t, profile_id: targetProfileId })),
        goals: candidate.goals.map((g) => ({ ...g, profile_id: targetProfileId })),
        goal_milestones: (candidate.goal_milestones ?? []).map((m) => ({ ...m, profile_id: targetProfileId })),
        habits: candidate.habits.map((h) => ({ ...h, profile_id: targetProfileId })),
        habit_completions: (candidate.habit_completions ?? []).map((c) => ({ ...c, profile_id: targetProfileId })),
        calendar_events: (candidate.calendar_events ?? []).map((e) => ({ ...e, profile_id: targetProfileId })),
        notes: (candidate.notes ?? []).map((n) => ({ ...n, profile_id: targetProfileId })),
        journal_entries: (candidate.journal_entries ?? []).map((j) => ({ ...j, profile_id: targetProfileId })),
        notifications: (candidate.notifications ?? []).map((n) => ({ ...n, profile_id: targetProfileId })),
        focus_sessions: (candidate.focus_sessions ?? []).map((f) => ({ ...f, profile_id: targetProfileId })),
      };
      this.saveDataset(normalized);
      return normalized;
    } catch {
      return null;
    }
  },
};
