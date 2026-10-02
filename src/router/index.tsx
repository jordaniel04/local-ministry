import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppLayout } from '@/components/AppLayout'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { LoginPage } from '@/pages/LoginPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { PeoplePage } from '@/pages/PeoplePage'
import { PersonDetailPage } from '@/pages/PersonDetailPage'
import { MinistriesPage } from '@/pages/MinistriesPage'
import { TasksPage } from '@/pages/TasksPage'
import { NotesPage } from '@/pages/NotesPage'
import { LeaderTrackingPage } from '@/pages/LeaderTrackingPage'
import { AttendancePage } from '@/pages/AttendancePage'
import { FormationPage } from '@/pages/FormationPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { StudyCyclesPage } from '@/pages/StudyCyclesPage'
import { FormationRoutesPage } from '@/pages/FormationRoutesPage'
import { ReportsPage } from '@/pages/ReportsPage'
import { AssessmentPlanPage } from '@/pages/AssessmentPlanPage'
import { AccessSettingsPage } from '@/pages/AccessSettingsPage'

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'people', element: <PeoplePage /> },
      { path: 'people/:id', element: <PersonDetailPage /> },
      { path: 'ministries', element: <MinistriesPage /> },
      { path: 'formation', element: <FormationPage /> },
      { path: 'reports', element: <ReportsPage /> },
      { path: 'settings', element: <ProtectedRoute roles={['admin']}><SettingsPage /></ProtectedRoute> },
      { path: 'settings/formation-routes', element: <ProtectedRoute roles={['admin']}><FormationRoutesPage /></ProtectedRoute> },
      { path: 'settings/study-cycles', element: <ProtectedRoute roles={['admin']}><StudyCyclesPage /></ProtectedRoute> },
      { path: 'settings/assessment-plan', element: <ProtectedRoute roles={['admin']}><AssessmentPlanPage /></ProtectedRoute> },
      { path: 'settings/access', element: <ProtectedRoute roles={['admin']}><AccessSettingsPage /></ProtectedRoute> },
      { path: 'settings/curriculum', element: <Navigate to="/settings/formation-routes" replace /> },
      { path: 'attendance', element: <AttendancePage /> },
      { path: 'tasks', element: <TasksPage /> },
      { path: 'notes', element: <NotesPage /> },
      { path: 'leader-tracking', element: <LeaderTrackingPage /> },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/dashboard" replace />,
  },
])
