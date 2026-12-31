import type { RouteObject } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { HabitsPage } from '../features/abitudini/HabitsPage';
import { AiAnalystPage } from '../features/ai/AiAnalystPage';
import { LearningPage } from '../features/apprendimento/LearningPage';
import { DiaryPage } from '../features/diario/DiaryPage';
import { FitnessPage } from '../features/fitness/FitnessPage';
import { GoalsPage } from '../features/obiettivi/GoalsPage';
import { HomePage } from '../features/home/HomePage';
import { ProjectsPage } from '../features/progetti/ProjectsPage';
import { SchoolPage } from '../features/scuola/SchoolPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { TodayPage } from '../features/oggi/TodayPage';
import NotFoundPage from './NotFoundPage';
import { RouteErrorPage } from './RouteErrorPage';

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'abitudini', element: <HabitsPage /> },
      { path: 'fitness', element: <FitnessPage /> },
      { path: 'scuola', element: <SchoolPage /> },
      { path: 'apprendimento', element: <LearningPage /> },
      { path: 'progetti', element: <ProjectsPage /> },
      { path: 'ai-analyst', element: <AiAnalystPage /> },
      { path: 'oggi', element: <TodayPage /> },
      { path: 'obiettivi', element: <GoalsPage /> },
      { path: 'diario', element: <DiaryPage /> },
      { path: 'impostazioni', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
