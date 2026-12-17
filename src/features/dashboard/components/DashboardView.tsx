import { CalendarCheck, BookOpen, CircleCheck, ClipboardList, HeartHandshake, Users, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLocalRoute } from '@/features/formation/hooks/useEnrollment'
import { useActiveStudyCycle } from '@/features/formation/hooks/useStudyCycles'
import { cn } from '@/lib/utils'
import { useFormationStats, useLastAttendance, useLeaderAlerts, useTasksStats } from '../hooks/useDashboard'

type Figure = { icon: LucideIcon; value: string; label: string }

type Shortcut = {
  to: string
  icon: LucideIcon
  title: string
  // Texto de estado: dice qué pasa, no solo el color.
  status: string
  pending: boolean
}

function FormationFigures({ figures }: { figures: Figure[] }) {
  return (
    <section aria-label="Formación" className="grid grid-cols-3 gap-2 sm:gap-3">
      {figures.map(({ icon: Icon, value, label }) => (
        <div key={label} className="flex flex-col items-center gap-2 rounded-2xl border bg-card px-2 py-4 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <Icon className="size-6" aria-hidden="true" />
          </span>
          <p className="text-2xl font-bold leading-none tabular-nums">{value}</p>
          <p className="text-xs leading-tight text-muted-foreground">{label}</p>
        </div>
      ))}
    </section>
  )
}

function ShortcutTile({ to, icon: Icon, title, status, pending }: Shortcut) {
  return (
    <Link
      to={to}
      className="flex min-h-36 flex-col items-center justify-center gap-2 rounded-2xl border bg-card px-3 py-5 text-center transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="flex size-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
        <Icon className="size-8" aria-hidden="true" />
      </span>
      <span className="text-lg font-semibold leading-tight">{title}</span>
      <span className={cn('inline-flex items-center gap-1.5 text-sm', pending ? 'font-medium text-foreground' : 'text-muted-foreground')}>
        {pending
          ? <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-gold" />
          : <CircleCheck className="size-4 shrink-0" aria-hidden="true" />}
        {status}
      </span>
    </Link>
  )
}

function LoadingBlock() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2"><div className="h-36 animate-pulse rounded-2xl border bg-muted" /><div className="h-36 animate-pulse rounded-2xl border bg-muted" /><div className="h-36 animate-pulse rounded-2xl border bg-muted" /></div>
      <div className="grid grid-cols-2 gap-3"><div className="h-36 animate-pulse rounded-2xl border bg-muted" /><div className="h-36 animate-pulse rounded-2xl border bg-muted" /></div>
    </div>
  )
}

export function DashboardView() {
  const tasks = useTasksStats()
  const formation = useFormationStats()
  const attendance = useLastAttendance()
  const leaders = useLeaderAlerts()
  const cycle = useActiveStudyCycle()
  const route = useLocalRoute()

  const loading = tasks.isLoading || formation.isLoading || attendance.isLoading || leaders.isLoading
  const failed = tasks.isError || formation.isError || attendance.isError || leaders.isError
  const withoutSession = leaders.data?.withoutSession.length ?? 0
  const overdue = tasks.data?.overdue ?? 0
  const lastClass = attendance.data

  const figures: Figure[] = [
    { icon: Users, value: String(formation.data?.enrolledPeople ?? 0), label: 'Personas en la ruta' },
    { icon: BookOpen, value: String(formation.data?.activeModuleEnrollments ?? 0), label: 'Manuales en curso' },
    { icon: CalendarCheck, value: lastClass ? `${lastClass.attendees}/${lastClass.total}` : '—', label: lastClass ? 'Asistieron a la última sesión' : 'Aún sin sesiones' },
  ]

  const shortcuts: Shortcut[] = [
    {
      to: '/tasks', icon: ClipboardList, title: 'Tareas',
      status: overdue ? `${overdue} ${overdue === 1 ? 'vencida' : 'vencidas'}` : 'Al día',
      pending: overdue > 0,
    },
    {
      to: '/leader-tracking', icon: HeartHandshake, title: 'Seguimiento 1:1',
      status: withoutSession ? `${withoutSession} sin sesión en 30 días` : 'Al día',
      pending: withoutSession > 0,
    },
  ]

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">¿Cómo va la formación?</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Ciclo en curso: {cycle.data?.name ?? 'ninguno'}{route.data ? ` · Ruta: ${route.data.name}` : ''}
        </p>
      </header>

      {failed && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">No se pudieron cargar algunas cifras. Recarga la página para intentarlo de nuevo.</p>}

      {loading ? <LoadingBlock /> : (
        <>
          <FormationFigures figures={figures} />

          <section className="space-y-2">
            <h2 className="text-base font-semibold">Líderes</h2>
            <div className="grid grid-cols-2 gap-3">
              {shortcuts.map((shortcut) => <ShortcutTile key={shortcut.to} {...shortcut} />)}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
