import { BookOpen, CalendarCheck, ChevronRight, Church, ClipboardCheck, RefreshCw, ShieldCheck, UserMinus, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLocalRoute } from '@/features/formation/hooks/useEnrollment'
import { useActiveStudyCycle } from '@/features/formation/hooks/useStudyCycles'

type Entry = { to: string; label: string; description: string; icon: LucideIcon }

const GROUPS: { title: string; entries: Entry[] }[] = [
  {
    title: 'Formación',
    entries: [
      { to: '/settings/formation-routes', label: 'Rutas de formación', description: 'Rutas, manuales y lecciones.', icon: BookOpen },
      { to: '/settings/study-cycles', label: 'Ciclos de estudio', description: 'Ciclo en curso y sus manuales.', icon: RefreshCw },
      { to: '/settings/assessment-plan', label: 'Plan de notas', description: 'Escala y ponderaciones por manual.', icon: ClipboardCheck },
      { to: '/settings/attendance-grade', label: 'Asistencia en notas', description: 'Cultos que cuentan para la nota de asistencia.', icon: CalendarCheck },
    ],
  },
  {
    title: 'Iglesia y accesos',
    entries: [
      { to: '/settings/ministries', label: 'Ministerios y líderes', description: 'Listado de ministerios y quién los lidera.', icon: Church },
      { to: '/settings/excluded-people', label: 'Personas dadas de baja', description: 'Bajas con fecha y motivo; desde aquí se reactivan.', icon: UserMinus },
      { to: '/settings/access', label: 'Usuarios y permisos', description: 'Roles y módulos editables por cuenta.', icon: ShieldCheck },
    ],
  },
]

export function SettingsPage() {
  const { data: activeCycle } = useActiveStudyCycle()
  const { data: route } = useLocalRoute()

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-1 md:flex-row md:items-baseline md:justify-between md:gap-4">
        <h1 className="text-2xl font-bold md:text-3xl">Administración</h1>
        <p className="text-sm text-muted-foreground">
          Ciclo en curso: {activeCycle?.name ?? 'ninguno'}{route ? ` · Ruta: ${route.name}` : ''}
        </p>
      </header>

      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        {GROUPS.map((group) => (
          <section key={group.title} aria-labelledby={`group-${group.title}`}>
            <h2 id={`group-${group.title}`} className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{group.title}</h2>
            <ul className="overflow-hidden rounded-2xl border">
              {group.entries.map(({ to, label, description, icon: Icon }) => (
                <li key={to} className="border-b last:border-b-0">
                  <Link to={to} className="flex min-h-20 items-center gap-3.5 px-4 py-3 hover:bg-muted/40">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground"><Icon className="size-5" aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{label}</span>
                      <span className="block text-sm text-muted-foreground">{description}</span>
                    </span>
                    <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
