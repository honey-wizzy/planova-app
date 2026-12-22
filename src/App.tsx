/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ToastProvider } from './context/ToastContext';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';
import { FocusTimerProvider } from './context/FocusTimerContext';
import { OnboardingView } from './components/OnboardingView';
import { AppShell } from './components/AppShell';
import { DashboardView } from './views/DashboardView';
import { TasksView } from './views/TasksView';
import { GoalsView } from './views/GoalsView';
import { HabitsView } from './views/HabitsView';
import { FocusView } from './views/FocusView';
import { CalendarView } from './views/CalendarView';
import { NotesJournalView } from './views/NotesJournalView';
import { AnalyticsView } from './views/AnalyticsView';
import { GrowthView } from './views/GrowthView';
import { SettingsView } from './views/SettingsView';

const WorkspaceRouter: React.FC = () => {
  const { dataset, activeRoute } = useWorkspace();

  if (!dataset) {
    return <OnboardingView />;
  }

  const renderView = () => {
    switch (activeRoute) {
      case 'dashboard': return <DashboardView />;
      case 'tasks': return <TasksView />;
      case 'goals': return <GoalsView />;
      case 'habits': return <HabitsView />;
      case 'focus': return <FocusView />;
      case 'calendar': return <CalendarView />;
      case 'notes': return <NotesJournalView />;
      case 'analytics': return <AnalyticsView />;
      case 'growth': return <GrowthView />;
      case 'settings': return <SettingsView />;
      default: return <DashboardView />;
    }
  };

  return <AppShell>{renderView()}</AppShell>;
};

export default function App() {
  return (
    <ToastProvider>
      <WorkspaceProvider>
        <FocusTimerProvider>
          <WorkspaceRouter />
        </FocusTimerProvider>
      </WorkspaceProvider>
    </ToastProvider>
  );
}
