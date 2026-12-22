import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Sun,
  Moon,
  Trash2,
  User,
  Calendar,
  Target,
  Timer,
} from 'lucide-react';
import { PlanovaLogo } from './PlanovaLogo';
import { useWorkspace } from '../context/WorkspaceContext';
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

export const OnboardingView: React.FC = () => {
  const {
    profiles,
    enterWorkspace,
    switchProfile,
    deleteProfile,
    resolvedTheme,
    toggleTheme,
  } = useWorkspace();

  const [mode, setMode] = useState<'welcome' | 'customize'>('welcome');
  const [fullName, setFullName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [objectives, setObjectives] = useState<string[]>([
    'Daily Planning',
    'Goal Achievement',
    'Deep Focus Work',
  ]);
  const [workingHoursStart, setWorkingHoursStart] = useState('09:00');
  const [workingHoursEnd, setWorkingHoursEnd] = useState('17:00');
  const [timezone, setTimezone] = useState(
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  );
  const [themePref, setThemePref] = useState<ThemePreference>(resolvedTheme);
  const [includeStarterData, setIncludeStarterData] = useState(true);

  const toggleObjective = (label: string) => {
    setObjectives((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const handleQuickEnter = () => {
    enterWorkspace({
      fullName: 'Alex Morgan',
      displayName: 'Alex',
      email: 'alex@planova.local',
      objectives: ['Daily Planning', 'Goal Achievement', 'Deep Focus Work'],
      workingHoursStart: '09:00',
      workingHoursEnd: '17:00',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      theme: resolvedTheme,
      includeStarterData: true,
    });
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedFull = fullName.trim() || 'Alex Morgan';
    const resolvedDisplay = displayName.trim() || resolvedFull.split(' ')[0];
    enterWorkspace({
      fullName: resolvedFull,
      displayName: resolvedDisplay,
      email: email.trim() || undefined,
      objectives,
      workingHoursStart,
      workingHoursEnd,
      timezone,
      theme: themePref,
      includeStarterData,
    });
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F8FAFC] dark:bg-[#0B1221] text-slate-900 dark:text-slate-100">
      {/* Left Brand Showcase Column */}
      <div className="relative lg:w-[46%] xl:w-[44%] bg-[#0B1221] text-white px-8 py-10 lg:px-14 lg:py-14 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800">
        <div className="flex items-center justify-between gap-4">
          <PlanovaLogo size={34} showWordmark wordmarkClassName="text-xl font-bold tracking-tight text-white" />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div className="my-12 lg:my-0 max-w-md">
          <p className="text-sm font-medium text-[#A78BFA] mb-3">
            Plan your day. Elevate your life.
          </p>
          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight leading-[1.15] text-white"
            style={{ textWrap: 'balance' }}
          >
            One calm workspace for priorities, goals, and deep work.
          </h1>
          <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed">
            Organize daily tasks, track long-term milestones, build lasting habits,
            and reflect on meaningful progress—saved privately in your browser.
          </p>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 border-t border-slate-800">
            <div>
              <Calendar className="w-4 h-4 text-[#A78BFA] mb-2" />
              <div className="text-sm font-semibold text-white">Daily Planner</div>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                Tasks synced live with your calendar views.
              </p>
            </div>
            <div>
              <Target className="w-4 h-4 text-[#A78BFA] mb-2" />
              <div className="text-sm font-semibold text-white">Goals & Habits</div>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                Milestones, streaks, and monthly heatmaps.
              </p>
            </div>
            <div>
              <Timer className="w-4 h-4 text-[#A78BFA] mb-2" />
              <div className="text-sm font-semibold text-white">Focus & Growth</div>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                Global Pomodoro timer, journal, and analytics.
              </p>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          Local-first storage · Zero external accounts required · Export backups anytime
        </p>
      </div>

      {/* Right Interactive Workspace Entry Column */}
      <div className="flex-1 flex items-center justify-center px-6 py-10 sm:px-10 lg:px-16">
        <div className="w-full max-w-md">
          {/* Segmented mode switcher */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 mb-8">
            <button
              type="button"
              onClick={() => setMode('welcome')}
              className={`flex-1 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                mode === 'welcome'
                  ? 'bg-white dark:bg-[#131D33] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Quick Start
            </button>
            <button
              type="button"
              onClick={() => setMode('customize')}
              className={`flex-1 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                mode === 'customize'
                  ? 'bg-white dark:bg-[#131D33] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Customize Profile
            </button>
          </div>

          {mode === 'welcome' ? (
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Enter your workspace
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Launch immediately with a pre-configured demo profile containing realistic
                editable tasks, goals, habits, and analytics—or create your own profile.
              </p>

              <div className="mt-7 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={handleQuickEnter}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold transition-colors shadow-sm"
                >
                  Enter Workspace
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setMode('customize')}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/80 text-slate-800 dark:text-slate-100 text-sm font-medium transition-colors"
                >
                  Set up personal profile
                </button>
              </div>

              {profiles.length > 0 && (
                <div className="mt-9 pt-7 border-t border-slate-200 dark:border-slate-800">
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
                    Saved Workspaces
                  </h3>
                  <div className="space-y-2">
                    {profiles.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800"
                      >
                        <button
                          type="button"
                          onClick={() => switchProfile(p.id)}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left"
                        >
                          <span className="w-8 h-8 rounded-lg bg-[#EDE9FE] dark:bg-[#6D28D9]/25 text-[#6D28D9] dark:text-[#A78BFA] flex items-center justify-center shrink-0">
                            <User className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                              {p.full_name}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {p.working_hours_start}–{p.working_hours_end} · {p.timezone}
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteProfile(p.id)}
                          aria-label={`Remove ${p.full_name}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleCustomSubmit} className="space-y-5">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Personalize PLANOVA
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Every setting can be adjusted later inside Preferences.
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
                    placeholder="Jordan Rivera"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40 focus:border-[#6D28D9]"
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
                    placeholder="Jordan"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40 focus:border-[#6D28D9]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Email (optional, local only)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jordan@example.com"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40 focus:border-[#6D28D9]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Primary Objectives
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {OBJECTIVE_OPTIONS.map((obj) => {
                    const active = objectives.includes(obj);
                    return (
                      <button
                        key={obj}
                        type="button"
                        onClick={() => toggleObjective(obj)}
                        className={`flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium rounded-lg border transition-colors text-left ${
                          active
                            ? 'bg-[#EDE9FE]/80 dark:bg-[#6D28D9]/20 border-[#6D28D9] text-[#5B21B6] dark:text-[#C4B5FD]'
                            : 'bg-white dark:bg-[#11192C] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        <span className="truncate">{obj}</span>
                        {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Day Start
                  </label>
                  <input
                    type="time"
                    value={workingHoursStart}
                    onChange={(e) => setWorkingHoursStart(e.target.value)}
                    className="w-full px-3 py-2 text-sm tabular-nums rounded-lg bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Day End
                  </label>
                  <input
                    type="time"
                    value={workingHoursEnd}
                    onChange={(e) => setWorkingHoursEnd(e.target.value)}
                    className="w-full px-3 py-2 text-sm tabular-nums rounded-lg bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Timezone
                  </label>
                  <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
                  >
                    {TIMEZONE_OPTIONS.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Theme Preference
                  </label>
                  <select
                    value={themePref}
                    onChange={(e) => setThemePref(e.target.value as ThemePreference)}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/40"
                  >
                    <option value="light">Light Mode</option>
                    <option value="dark">Dark Mode</option>
                    <option value="system">Match System</option>
                  </select>
                </div>
              </div>

              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeStarterData}
                  onChange={(e) => setIncludeStarterData(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-[#6D28D9] focus:ring-[#6D28D9]"
                />
                <span className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  <strong className="font-semibold text-slate-900 dark:text-slate-100">
                    Include optional starter data
                  </strong>{' '}
                  — populates sample tasks, goals, habits, and journal entries you can edit or delete anytime.
                </span>
              </label>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold transition-colors shadow-sm"
              >
                Create Workspace
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
