import { CalendarCheck, NotebookPen, Presentation, Route, UserPlus, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLastAttendance } from '@/features/dashboard/hooks/useDashboard'
import { useModuleEnrollments } from '../hooks/useEnrollment'
import { cn } from '@/lib/utils'
import { CycleSetupChecklist } from './CycleSetupChecklist'

type Tile = { section: string; icon: LucideIcon; title: string; hint: string }

// Cada tarjeta lleva a una sección de Formación; el texto de abajo dice qué hay ahí.
export function FormationHub() {
  const enrollments = useModuleEnrollments()
  const lastClass = useLastAttendance()
  // Personas distintas que cursan algo ahora (una persona en dos manuales cuenta una vez).
  const learners = enrollments.data
    ? new Set(enrollments.data.filter((row) => row.status === 'in_progress').map((row) => row.formation_enrollments?.person_id)).size
    : undefined

  const tiles: Tile[] = [
    { section: 'enrollment', icon: UserPlus, title: 'Matrícula', hint: learners === undefined ? 'Inscribir y ver quién cursa' : `${learners} ${learners === 1 ? 'persona cursando' : 'personas cursando'}` },
    { section: 'gradebook', icon: NotebookPen, title: 'Notas', hint: 'Cuaderno de cada manual' },
    { section: 'exposition-groups', icon: Presentation, title: 'Exposiciones', hint: 'Grupos y calificación' },
    { section: 'route', icon: Route, title: 'Avance en la ruta', hint: 'Dónde está cada persona' },
    { section: 'attendance', icon: CalendarCheck, title: 'Asistencia', hint: lastClass.data ? `Última: ${lastClass.data.attendees}/${lastClass.data.total} asistieron` : 'Registrar cultos' },
  ]

  return (
    <div className="space-y-5">
      <CycleSetupChecklist />
      <div className="grid grid-cols-2 gap-3">
        {tiles.map(({ section, icon: Icon, title, hint }, index) => (
          <Link
            key={section}
            to={`?section=${section}`}
            className={cn(
              'flex min-h-36 flex-col items-center justify-center gap-2 rounded-2xl border bg-card px-3 py-5 text-center transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              index === tiles.length - 1 && tiles.length % 2 === 1 && 'col-span-2'
            )}
          >
            <span className="flex size-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              <Icon className="size-8" aria-hidden="true" />
            </span>
            <span className="text-lg font-semibold leading-tight">{title}</span>
            <span className="text-sm text-muted-foreground">{hint}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
