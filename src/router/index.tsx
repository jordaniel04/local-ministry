import { createBrowserRouter, Navigate, useSearchParams } from 'react-router-dom'
import { AppLayout } from '@/components/AppLayout'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { LoginPage } from '@/pages/LoginPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { PeoplePage } from '@/pages/PeoplePage'
import { PersonDetailPage } from '@/pages/PersonDetailPage'
import { MinistriesPage } from '@/pages/MinistriesPage'
import { TasksPage } from '@/pages/TasksPage'
import { SectionTabs, type SectionTab } from '@/components/SectionTabs'
import { LeaderTrackingPage } from '@/pages/LeaderTrackingPage'
import { FormationPage } from '@/pages/FormationPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { StudyCyclesPage } from '@/pages/StudyCyclesPage'
import { FormationRoutesPage } from '@/pages/FormationRoutesPage'
import { ReportsPage } from '@/pages/ReportsPage'
import { AssessmentPlanPage } from '@/pages/AssessmentPlanPage'
import { AccessSettingsPage } from '@/pages/AccessSettingsPage'
import { AttendanceGradePage } from '@/pages/AttendanceGradePage'
import { ExcludedPeoplePage } from '@/pages/ExcludedPeoplePage'

const LEADER_TABS: SectionTab[] = [
  { to: '/tasks', label: 'Tareas' },
  { to: '/leader-tracking', label: 'Seguimiento 1:1' },
]

// La asistencia ahora vive dentro de Formación; se conservan los enlaces antiguos.
function AttendanceRedirect() {
  const [params] = useSearchParams()
  const person = params.get('person')
  return <Navigate to={`/formation?section=attendance${person ? `&person=${person}` : ''}`} replace />
}

export const router =createBrowserRouter([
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
      {
        element: <SectionTabs label="Líderes" tabs={LEADER_TABS} />,
        children: [
          { path: 'tasks', element: <TasksPage /> },
          { path: 'leader-tracking', element: <LeaderTrackingPage /> },
        ],
      },
      { path: 'attendance', element: <AttendanceRedirect /> },
      { path: 'formation', element: <FormationPage /> },
      { path: 'reports', element: <ReportsPage /> },
      { path: 'settings', element: <ProtectedRoute roles={['admin']}><SettingsPage /></ProtectedRoute> },
      { path: 'settings/formation-routes', element: <ProtectedRoute roles={['admin']}><FormationRoutesPage /></ProtectedRoute> },
      { path: 'settings/study-cycles', element: <ProtectedRoute roles={['admin']}><StudyCyclesPage /></ProtectedRoute> },
      { path: 'settings/assessment-plan', element: <ProtectedRoute roles={['admin']}><AssessmentPlanPage /></ProtectedRoute> },
      { path: 'settings/ministries', element: <ProtectedRoute roles={['admin']}><MinistriesPage /></ProtectedRoute> },
      { path: 'ministries', element: <Navigate to="/settings/ministries" replace /> },
      { path: 'settings/attendance-grade', element: <ProtectedRoute roles={['admin']}><AttendanceGradePage /></ProtectedRoute> },
      { path: 'settings/excluded-people', element: <ProtectedRoute roles={['admin']}><ExcludedPeoplePage /></ProtectedRoute> },
      { path: 'settings/access', element: <ProtectedRoute roles={['admin']}><AccessSettingsPage /></ProtectedRoute> },
      { path: 'settings/curriculum', element: <Navigate to="/settings/formation-routes" replace /> },
      { path: 'notes', element: <Navigate to="/formation?section=exposition-notes" replace /> },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/dashboard" replace />,
  },
])
