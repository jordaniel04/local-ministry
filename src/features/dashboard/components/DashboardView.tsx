import { Link } from 'react-router-dom'
import { usePermissions } from '@/features/auth/permissions'
import { useLocalRoute } from '@/features/formation/hooks/useEnrollment'
import { useActiveStudyCycle } from '@/features/formation/hooks/useStudyCycles'
import { cn } from '@/lib/utils'
import { useFormationStats, useLastAttendance, useLeaderAlerts, usePeopleStats, useTasksStats } from '../hooks/useDashboard'

type TaskRow = {
  to: string
  title: string
  detail: string
  action: string
  // true: hay algo por hacer (punto dorado y botón principal). false: es consulta (botón secundario).
  pending: boolean
}

function TaskList({ rows }: { rows: TaskRow[] }) {
  return (
    <section aria-label="Pendientes de la semana" className="overflow-hidden rounded-xl border bg-card">
      {rows.map((row) => (
        <div key={row.to + row.title} className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b px-5 py-4 last:border-b-0">
          <span aria-hidden="true" className={cn('size-2.5 shrink-0 rounded-full', row.pending ? 'bg-gold' : 'bg-border')} />
          <div className="min-w-0 flex-1 basis-56">
            <p className="font-semibold">{row.title}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">{row.detail}</p>
          </div>
          <Link
            to={row.to}
            className={cn(
              'inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              row.pending ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'border border-primary/30 text-primary hover:bg-accent'
            )}
          >
            {row.action}
          </Link>
        </div>
      ))}
    </section>
  )
}

function StatTile({ value, label, hint }: { value: number; label: string; hint?: string }) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <p className="text-3xl font-bold tabular-nums">{value}</p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
      {hint && <p className="mt-2 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

function LoadingBlock() {
  return <div className="space-y-4"><div className="h-48 animate-pulse rounded-xl border bg-muted" /><div className="h-24 animate-pulse rounded-xl border bg-muted" /></div>
}

export function DashboardView() {
  const { role } = usePermissions()
  const people = usePeopleStats()
  const tasks = useTasksStats()
  const formation = useFormationStats()
  const attendance = useLastAttendance()
  const leaders = useLeaderAlerts()
  const cycle = useActiveStudyCycle()
  const route = useLocalRoute()

  const loading = people.isLoading || tasks.isLoading || formation.isLoading || attendance.isLoading || leaders.isLoading
  const withoutSession = leaders.data?.withoutSession ?? []
  const inProgress = formation.data?.activeModuleEnrollments ?? 0

  const attendanceRow: TaskRow = {
    to: '/attendance',
    title: attendance.data ? 'Registrar asistencia' : 'Crear la primera sesión',
    detail: attendance.data ? `Última sesión: ${attendance.data.title} · ${attendance.data.attendees} asistentes registrados.` : 'Aún no hay sesiones realizadas.',
    action: attendance.data ? 'Registrar' : 'Crear sesión',
    pending: true,
  }
  const gradebookRow: TaskRow = {
    to: '/formation?section=gradebook',
    title: 'Completar notas de formación',
    detail: `${inProgress} participaciones en curso.`,
    action: 'Abrir notas',
    pending: inProgress > 0,
  }
  const trackingRow: TaskRow = {
    to: '/leader-tracking',
    title: 'Seguimiento de líderes',
    detail: withoutSession.length ? `${withoutSession.length} líderes sin sesión en los últimos 30 días.` : 'Todos los líderes tienen una sesión reciente.',
    action: 'Ver líderes',
    pending: false,
  }

  let heading = 'Esta semana'
  let rows: TaskRow[] = [attendanceRow, gradebookRow, trackingRow]
  if (role === 'operator') {
    rows = [attendanceRow, { to: '/formation?section=enrollment', title: 'Matricular personas', detail: 'Inscribe personas y registra su participación en los manuales del ciclo.', action: 'Abrir matrícula', pending: false }, gradebookRow]
  } else if (role === 'viewer') {
    heading = 'Resumen'
    rows = [
      { to: '/reports', title: 'Estadística trimestral', detail: 'Cifras para el informe ministerial por año y trimestre.', action: 'Ver reporte', pending: false },
      { to: '/formation?section=route', title: 'Avance en la ruta', detail: 'Cómo avanza cada persona en el ciclo en curso.', action: 'Ver avance', pending: false },
      trackingRow,
    ]
  }

  return (
    <div className="mx-auto max-w-4xl space-y-7">
      <header>
        <p className="text-sm text-muted-foreground">
          Ciclo en curso: {cycle.data?.name ?? 'ninguno'}{route.data ? ` · Ruta: ${route.data.name}` : ''}
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">{heading}</h1>
      </header>

      {loading ? <LoadingBlock /> : (
        <>
          <TaskList rows={rows} />

          <section aria-label="Cifras" className="grid gap-4 sm:grid-cols-3">
            <StatTile value={people.data?.total ?? 0} label="personas activas" hint={`${people.data?.members ?? 0} miembros · ${people.data?.believers ?? 0} creyentes · ${people.data?.visitors ?? 0} visitantes`} />
            <StatTile value={formation.data?.enrolledPeople ?? 0} label="personas en la ruta" />
            <StatTile value={tasks.data?.doneThisWeek ?? 0} label="tareas completadas esta semana" />
          </section>
        </>
      )}
    </div>
  )
}
