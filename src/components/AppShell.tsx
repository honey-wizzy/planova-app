import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  CheckSquare,
  Target,
  Repeat,
  Timer,
  Calendar,
  BookOpen,
  BarChart3,
  Award,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Bell,
  Sun,
  Moon,
  Menu,
  X,
  LogOut,
  CheckCheck,
  Trash2,
} from 'lucide-react';
import { PlanovaLogo } from './PlanovaLogo';
import { QuickSearchModal } from './QuickSearchModal';
import { useWorkspace } from '../context/WorkspaceContext';
import { useFocusTimer } from '../context/FocusTimerContext';
import type { AppRoute } from '../types/schema';
import { formatTimestamp } from '../utils/dates';

interface NavItem {
  id: AppRoute;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'core' | 'insights';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard, group: 'core' },
  { id: 'tasks', label: 'Daily Planner', shortLabel: 'Tasks', icon: CheckSquare, group: 'core' },
  { id: 'goals', label: 'Goals & Milestones', shortLabel: 'Goals', icon: Target, group: 'core' },
  { id: 'habits', label: 'Habit Tracker', shortLabel: 'Habits', icon: Repeat, group: 'core' },
  { id: 'focus', label: 'Focus Mode', shortLabel: 'Focus', icon: Timer, group: 'core' },
  { id: 'calendar', label: 'Calendar', shortLabel: 'Calendar', icon: Calendar, group: 'core' },
  { id: 'notes', label: 'Notes & Journal', shortLabel: 'Notes', icon: BookOpen, group: 'insights' },
  { id: 'analytics', label: 'Analytics', shortLabel: 'Stats', icon: BarChart3, group: 'insights' },
  { id: 'growth', label: 'Growth & Awards', shortLabel: 'Growth', icon: Award, group: 'insights' },
];

const ROUTE_TITLES: Record<AppRoute, string> = {
  dashboard: 'Dashboard',
  tasks: 'Daily Planner',
  goals: 'Goals & Milestones',
  habits: 'Habit Tracker',
  focus: 'Focus Mode',
  calendar: 'Calendar',
  notes: 'Notes & Journal',
  analytics: 'Productivity Analytics',
  growth: 'Personal Growth & Achievements',
  settings: 'Settings & Preferences',
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    dataset,
    activeRoute,
    setActiveRoute,
    resolvedTheme,
    toggleTheme,
    updatePreferences,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    signOutToWelcome,
  } = useWorkspace();
  const { isRunning, formattedTime, mode } = useFocusTimer();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const collapsed = dataset?.user_preferences.sidebar_collapsed ?? false;
  const unreadCount = dataset?.notifications.filter((n) => !n.read).length ?? 0;

  // Cmd/Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Close notifications popover on outside click
  useEffect(() => {
    if (!notifOpen) return;
    const onDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [notifOpen]);

  if (!dataset) return null;

  const navigate = (route: AppRoute) => {
    setActiveRoute(route);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const toggleCollapsed = () => {
    updatePreferences({ sidebar_collapsed: !collapsed });
  };

  const initials = dataset.profiles.display_name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const coreItems = NAV_ITEMS.filter((i) => i.group === 'core');
  const insightItems = NAV_ITEMS.filter((i) => i.group === 'insights');
  const mobileBottomItems: AppRoute[] = ['dashboard', 'tasks', 'focus', 'calendar'];

  const renderSidebarLinks = (isCollapsed: boolean) => (
    <div className="flex flex-col flex-1 overflow-y-auto px-3 py-4 gap-6">
      <nav aria-label="Workspace navigation" className="space-y-1">
        {!isCollapsed && (
          <div className="px-3 mb-2 text-[11px] font-medium text-slate-400">
            Workspace
          </div>
        )}
        {coreItems.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              title={isCollapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#6D28D9] text-white'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
              } ${isCollapsed ? 'justify-center px-2' : ''}`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span className="truncate">{item.label}</span>}
              {!isCollapsed && item.id === 'focus' && isRunning && (
                <span className="ml-auto font-mono text-[11px] tabular-nums text-[#DDD6FE]">
                  {formattedTime}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <nav aria-label="Reflection and insights" className="space-y-1">
        {!isCollapsed && (
          <div className="px-3 mb-2 text-[11px] font-medium text-slate-400">
            Insights
          </div>
        )}
        {insightItems.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              title={isCollapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#6D28D9] text-white'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
              } ${isCollapsed ? 'justify-center px-2' : ''}`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0B1221] text-slate-900 dark:text-slate-100">
      {/* Desktop Collapsible Sidebar (Deep Navy) */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-[#0B1221] border-r border-slate-800/90 text-white sticky top-0 h-screen transition-[width] duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[252px]'
        }`}
      >
        <div className={`h-16 flex items-center border-b border-slate-800/80 px-4 ${collapsed ? 'justify-center' : 'justify-between'}`}>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="focus:outline-none"
            aria-label="PLANOVA Home"
          >
            <PlanovaLogo
              size={30}
              showWordmark={!collapsed}
              wordmarkClassName="text-base font-bold tracking-tight text-white"
            />
          </button>
          {!collapsed && (
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {renderSidebarLinks(collapsed)}

        <div className="p-3 border-t border-slate-800/80 space-y-1">
          {collapsed && (
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="w-full flex items-center justify-center py-2.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('settings')}
            title={collapsed ? 'Settings' : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              activeRoute === 'settings'
                ? 'bg-[#6D28D9] text-white'
                : 'text-slate-300 hover:bg-white/8 hover:text-white'
            } ${collapsed ? 'justify-center px-2' : ''}`}
          >
            <Settings className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate">Settings</span>}
          </button>
          <button
            type="button"
            onClick={signOutToWelcome}
            title={collapsed ? 'Switch Profile' : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-white/8 transition-colors whitespace-nowrap ${
              collapsed ? 'justify-center px-2' : ''
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate">Switch Profile</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-[#0B1221] text-white flex flex-col h-full shadow-2xl border-r border-slate-800">
            <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800">
              <PlanovaLogo size={30} showWordmark wordmarkClassName="text-base font-bold tracking-tight text-white" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderSidebarLinks(false)}
            <div className="p-3 border-t border-slate-800 space-y-1">
              <button
                type="button"
                onClick={() => navigate('settings')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                  activeRoute === 'settings'
                    ? 'bg-[#6D28D9] text-white'
                    : 'text-slate-300 hover:bg-white/8'
                }`}
              >
                <Settings className="w-4 h-4" />
                Settings
              </button>
              <button
                type="button"
                onClick={signOutToWelcome}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-white/8"
              >
                <LogOut className="w-4 h-4" />
                Switch Profile
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="hidden sm:inline text-xs font-medium text-slate-400 dark:text-slate-500 whitespace-nowrap">
                PLANOVA
              </span>
              <span className="hidden sm:inline text-xs text-slate-300 dark:text-slate-600">/</span>
              <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                {ROUTE_TITLES[activeRoute]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {isRunning && activeRoute !== 'focus' && (
              <button
                type="button"
                onClick={() => navigate('focus')}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#EDE9FE] dark:bg-[#6D28D9]/25 text-[#5B21B6] dark:text-[#C4B5FD] text-xs font-medium hover:bg-[#DDD6FE] dark:hover:bg-[#6D28D9]/35 transition-colors whitespace-nowrap shrink-0"
              >
                <Timer className="w-3.5 h-3.5" />
                <span className="font-mono tabular-nums">{formattedTime}</span>
                <span className="hidden sm:inline">
                  {mode === 'short_break' || mode === 'long_break' ? 'Break' : 'Focus'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search workspace"
              className="inline-flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors text-xs whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Search</span>
            </button>

            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Notifications"
                className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[14px] h-[14px] px-0.5 flex items-center justify-center rounded-full bg-[#6D28D9] text-white text-[9px] font-semibold tabular-nums">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-[#11192C] border border-slate-200 dark:border-slate-700/80 shadow-xl overflow-hidden z-40">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Notifications
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#6D28D9] dark:text-[#A78BFA] hover:underline whitespace-nowrap"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
                    {dataset.notifications.length === 0 ? (
                      <div className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                        You are all caught up.
                      </div>
                    ) : (
                      dataset.notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`px-4 py-3 flex items-start gap-3 transition-colors ${
                            n.read
                              ? 'bg-transparent'
                              : 'bg-[#EDE9FE]/35 dark:bg-[#6D28D9]/10'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              markNotificationRead(n.id);
                              if (n.action_route) navigate(n.action_route);
                              setNotifOpen(false);
                            }}
                            className="flex-1 text-left min-w-0"
                          >
                            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {n.title}
                            </div>
                            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                              {n.message}
                            </p>
                            <div className="mt-1 text-[11px] text-slate-400 tabular-nums">
                              {formatTimestamp(n.created_at)}
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => dismissNotification(n.id)}
                            aria-label="Dismiss notification"
                            className="p-1 text-slate-400 hover:text-rose-500 transition-colors shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => navigate('settings')}
              title={`${dataset.profiles.full_name} — Settings`}
              className="ml-0.5 w-8 h-8 rounded-lg bg-[#0F172A] dark:bg-[#6D28D9] text-white text-xs font-semibold flex items-center justify-center hover:opacity-90 transition-opacity shrink-0"
            >
              {initials}
            </button>
          </div>
        </header>

        {/* Scrollable Content Viewport */}
        <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (Compact, <= 64px height) */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 grid grid-cols-5"
      >
        {mobileBottomItems.map((route) => {
          const item = NAV_ITEMS.find((n) => n.id === route)!;
          const Icon = item.icon;
          const active = activeRoute === route;
          return (
            <button
              key={route}
              type="button"
              onClick={() => navigate(route)}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                active
                  ? 'text-[#6D28D9] dark:text-[#A78BFA]'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full px-1">{item.shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
            !mobileBottomItems.includes(activeRoute)
              ? 'text-[#6D28D9] dark:text-[#A78BFA]'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Menu className="w-4 h-4" />
          <span>More</span>
        </button>
      </nav>

      <QuickSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
};
