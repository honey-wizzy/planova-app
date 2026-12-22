import React, { useRef, useState } from 'react';
import {
  Download,
  Upload,
  RotateCcw,
  Trash2,
  Sun,
  Moon,
  Monitor,
  Check,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../context/ToastContext';
import type { ThemePreference } from '../types/schema';

const OBJECTIVE_OPTIONS = [
  'Daily Planning',
  'Goal Achievement',
  'Habit Consistency',
  'Deep Focus Work',
  'Personal Reflection',
  'Academic & Study',
];

const TIMEZONE_OPTIONS = [
  Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'Asia/Tokyo',
  'Asia/Singapore',
  'Australia/Sydney',
].filter((tz, i, arr) => arr.indexOf(tz) === i);

export const SettingsView: React.FC = () => {
  const {
    dataset,
    updateProfile,
    updatePreferences,
    setTheme,
    loadStarterDataIntoCurrent,
    clearWorkspaceData,
    exportData,
    importData,
    signOutToWelcome,
  } = useWorkspace();
  const { showToast } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState(dataset?.profiles.full_name ?? '');
  const [displayName, setDisplayName] = useState(dataset?.profiles.display_name ?? '');
  const [email, setEmail] = useState(dataset?.profiles.email ?? '');
  const [objectives, setObjectives] = useState<string[]>(dataset?.profiles.objectives ?? []);
  const [workStart, setWorkStart] = useState(dataset?.profiles.working_hours_start ?? '09:00');
  const [workEnd, setWorkEnd] = useState(dataset?.profiles.working_hours_end ?? '17:00');
  const [timezone, setTimezone] = useState(dataset?.profiles.timezone ?? 'UTC');

  const [focusMins, setFocusMins] = useState(dataset?.user_preferences.default_focus_minutes ?? 25);
  const [shortBreakMins, setShortBreakMins] = useState(dataset?.user_preferences.default_short_break_minutes ?? 5);
  const [longBreakMins, setLongBreakMins] = useState(dataset?.user_preferences.default_long_break_minutes ?? 15);
  const [soundEnabled, setSoundEnabled] = useState(dataset?.user_preferences.sound_enabled !== false);

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [confirmStarterOpen, setConfirmStarterOpen] = useState(false);

  if (!dataset) return null;

  const toggleObjective = (obj: string) => {
    setObjectives((prev) =>
      prev.includes(obj) ? prev.filter((item) => item !== obj) : [...prev, obj]
    );
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      full_name: fullName.trim() || dataset.profiles.full_name,
      display_name: displayName.trim() || fullName.trim().split(' ')[0] || dataset.profiles.display_name,
      email: email.trim(),
      objectives,
      working_hours_start: workStart,
      working_hours_end: workEnd,
      timezone,
    });
  };

  const handleSaveTimer = (e: React.FormEvent) => {
    e.preventDefault();
    updatePreferences({
      default_focus_minutes: Math.max(5, Math.min(120, Number(focusMins) || 25)),
      default_short_break_minutes: Math.max(1, Math.min(30, Number(shortBreakMins) || 5)),
      default_long_break_minutes: Math.max(5, Math.min(60, Number(longBreakMins) || 15)),
      sound_enabled: soundEnabled,
    });
  };

  const handleExport = () => {
    const json = exportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `planova-backup-${dataset.profiles.display_name.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Workspace backup downloaded.');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        importData(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const themeOptions: { value: ThemePreference; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings & Preferences
        </h2>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Manage your profile, theme, focus timer defaults, and local data backups.
        </p>
      </div>

      {/* Appearance */}
      <section className="rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 p-6">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Appearance</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
          Choose how PLANOVA looks on this device.
        </p>
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = dataset.user_preferences.theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTheme(opt.value)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? 'bg-white dark:bg-[#11192C] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Profile Form */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 p-6 space-y-5"
      >
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Profile & Schedule</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Personalize greetings, objectives, and working hours.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Email (local workspace label)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
            Productivity Objectives
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {OBJECTIVE_OPTIONS.map((obj) => {
              const active = objectives.includes(obj);
              return (
                <button
                  key={obj}
                  type="button"
                  onClick={() => toggleObjective(obj)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                    active
                      ? 'bg-[#EDE9FE]/80 dark:bg-[#6D28D9]/20 border-[#6D28D9] text-[#5B21B6] dark:text-[#DDD6FE]'
                      : 'bg-transparent border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <span className="truncate">{obj}</span>
                  {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Workday Start
            </label>
            <input
              type="time"
              value={workStart}
              onChange={(e) => setWorkStart(e.target.value)}
              className="w-full px-3 py-2 text-sm tabular-nums rounded-lg bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Workday End
            </label>
            <input
              type="time"
              value={workEnd}
              onChange={(e) => setWorkEnd(e.target.value)}
              className="w-full px-3 py-2 text-sm tabular-nums rounded-lg bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Timezone
            </label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
            >
              {TIMEZONE_OPTIONS.map((tz) => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 py-2 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-medium transition-colors"
          >
            Save Profile
          </button>
        </div>
      </form>

      {/* Focus Timer Defaults */}
      <form
        onSubmit={handleSaveTimer}
        className="rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 p-6 space-y-5"
      >
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Focus Timer Defaults</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Adjust preset session lengths for Pomodoro cycles.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Focus (min)
            </label>
            <input
              type="number"
              min={5}
              max={120}
              value={focusMins}
              onChange={(e) => setFocusMins(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm tabular-nums rounded-lg bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Short Break (min)
            </label>
            <input
              type="number"
              min={1}
              max={30}
              value={shortBreakMins}
              onChange={(e) => setShortBreakMins(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm tabular-nums rounded-lg bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Long Break (min)
            </label>
            <input
              type="number"
              min={5}
              max={60}
              value={longBreakMins}
              onChange={(e) => setLongBreakMins(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm tabular-nums rounded-lg bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={soundEnabled}
            onChange={(e) => setSoundEnabled(e.target.checked)}
            className="rounded border-slate-300 text-[#6D28D9] focus:ring-[#6D28D9]"
          />
          Play subtle chime when a session finishes
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 py-2 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-medium transition-colors"
          >
            Save Timer Settings
          </button>
        </div>
      </form>

      {/* Data Management */}
      <section className="rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Data & Backups</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            All records are stored locally in your browser using a structured schema ready for export or migration.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON Backup
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            Import Backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setConfirmStarterOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Load Starter Data
          </button>

          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-rose-200 dark:border-rose-900/60 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear All Data
          </button>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Active workspace: <strong className="font-medium text-slate-800 dark:text-slate-200">{dataset.profiles.full_name}</strong>
          </span>
          <button
            type="button"
            onClick={signOutToWelcome}
            className="text-xs font-medium text-[#6D28D9] dark:text-[#A78BFA] hover:underline"
          >
            Switch or Create Profile
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmStarterOpen}
        onClose={() => setConfirmStarterOpen(false)}
        onConfirm={loadStarterDataIntoCurrent}
        title="Load starter data"
        message="This will replace your current tasks, goals, habits, events, notes, and journal entries with the sample starter dataset."
        confirmLabel="Load Starter Data"
        destructive={false}
      />

      <ConfirmDialog
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={clearWorkspaceData}
        title="Clear workspace data"
        message="This permanently removes all tasks, goals, habits, events, focus logs, notes, and journal entries from this profile. Consider exporting a JSON backup first."
        confirmLabel="Clear Everything"
      />
    </div>
  );
};
