import { BookOpenCheck, CalendarCheck, ClipboardCheck, LineChart, UserPlus } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  CycleSetupChecklist,
  EnrollmentManager,
  ExpositionManager,
  GradebookManager,
  PersonProgressView,
  StudentsProgressOverview,
} from '@/features/formation'
import { SessionList } from '@/features/attendance'
import { cn } from '@/lib/utils'
import { useActiveStudyCycle } from '@/features/formation/hooks/useStudyCycles'
import { useLocalRoute } from '@/features/formation/hooks/useEnrollment'

type Section = 'home' | 'enrollment' | 'gradebook' | 'exposition-groups' | 'exposition-notes' | 'route' | 'attendance'

const SECTIONS: Section[] = ['home', 'enrollment', 'gradebook', 'exposition-groups', 'exposition-notes', 'route', 'attendance']

const TABS: { label: string; target: Section; sections: Section[] }[] = [
  { label: 'Resumen', target: 'home', sections: ['home'] },
  { label: 'Matrícula', target: 'enrollment', sections: ['enrollment'] },
  { label: 'Notas', target: 'gradebook', sections: ['gradebook'] },
  { label: 'Exposiciones', target: 'exposition-groups', sections: ['exposition-groups', 'exposition-notes'] },
  { label: 'Avance en la ruta', target: 'route', sections: ['route'] },
  { label: 'Asistencia', target: 'attendance', sections: ['attendance'] },
]

const SUMMARY_CARDS: { target: Section; label: string; description: string; icon: typeof UserPlus; tone: string }[] = [
  { target: 'enrollment', label: 'Matrícula', description: 'Inscribir grupos, registrar formación previa y cerrar módulos.', icon: UserPlus, tone: 'bg-accent text-accent-foreground' },
  { target: 'gradebook', label: 'Notas', description: 'Registra las notas de cada participante y calcula el resultado.', icon: BookOpenCheck, tone: 'bg-accent text-accent-foreground' },
  { target: 'exposition-groups', label: 'Exposiciones', description: 'Organiza los grupos y registra sus notas.', icon: ClipboardCheck, tone: 'bg-gold/15 text-warning-foreground' },
  { target: 'route', label: 'Avance en la ruta', description: 'Consulta la ruta del ciclo en curso y el avance de cada persona.', icon: LineChart, tone: 'bg-accent text-accent-foreground' },
  { target: 'attendance', label: 'Asistencia', description: 'Crea sesiones y marca quién asistió.', icon: CalendarCheck, tone: 'bg-accent text-accent-foreground' },
]

// Traduce los parámetros de URL antiguos (?section=evaluation&view=...) a una sección actual.
function sectionFromParams(params: URLSearchParams): Section {
  const section = params.get('section')
  const view = params.get('view')
  if (section === 'attendance') return 'attendance'
  if (params.get('person') || section === 'students') return 'route'
  if (section === 'expositions' || (section === 'evaluation' && view === 'expositions')) return 'exposition-groups'
  if (section === 'evaluation' && view === 'gradebook') return 'gradebook'
  return SECTIONS.find((item) => item === section) ?? 'home'
}

export function FormationPage() {
  const { data: activeCycle } = useActiveStudyCycle()
  const { data: currentRoute } = useLocalRoute()
  const [searchParams, setSearchParams] = useSearchParams()
  const section = sectionFromParams(searchParams)
  const personId = searchParams.get('person') ?? ''

  function open(next: Section, person?: string) {
    const params: Record<string, string> = next === 'home' ? {} : { section: next }
    if (person) params.person = person
    setSearchParams(params)
  }

  const isExposition = section === 'exposition-groups' || section === 'exposition-notes'

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-1 md:flex-row md:items-baseline md:justify-between md:gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Formación</h1>
        <p className="text-sm text-muted-foreground">Ciclo en curso: {activeCycle?.name ?? 'ninguno'}{currentRoute ? ` · Ruta: ${currentRoute.name}` : ''}</p>
      </header>

      <nav aria-label="Formación" className="flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map((tab) => {
          const active = tab.sections.includes(section)
          return (
            <button
              key={tab.target}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => open(tab.target)}
              className={cn(
                'shrink-0 border-b-2 px-3 py-2 text-sm transition-colors',
                active ? 'border-primary font-medium text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              {tab.label}
            </button>
          )
        })}
      </nav>

      {section === 'home' && <CycleSetupChecklist />}

      {section === 'home' && (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {SUMMARY_CARDS.map(({ target, label, description, icon: Icon, tone }) => (
            <button
              key={target}
              type="button"
              onClick={() => open(target)}
              className="group flex min-h-44 flex-col rounded-2xl border bg-card p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className={cn('flex size-11 items-center justify-center rounded-xl', tone)}><Icon className="size-5" /></span>
              <span className="mt-5 font-semibold">{label}</span>
              <span className="mt-1 text-sm leading-5 text-muted-foreground">{description}</span>
              <span className="mt-auto pt-4 text-sm font-medium text-primary">Abrir →</span>
            </button>
          ))}
        </section>
      )}

      {section === 'enrollment' && <EnrollmentManager />}
      {section === 'gradebook' && <section className="evaluation-shell"><GradebookManager /></section>}

      {isExposition && (
        <section className="space-y-4">
          <div className="flex rounded-xl bg-muted p-1 md:inline-flex" role="group" aria-label="Exposiciones">
            {([['exposition-groups', 'Grupos'], ['exposition-notes', 'Calificar']] as const).map(([target, label]) => (
              <button key={target} type="button" aria-pressed={section === target} onClick={() => open(target)} className={cn('min-h-11 flex-1 rounded-lg px-5 text-sm md:min-h-9', section === target ? 'bg-background font-semibold shadow-sm' : 'text-muted-foreground')}>{label}</button>
            ))}
          </div>
          <div className="evaluation-shell">
            <ExpositionManager mode={section === 'exposition-groups' ? 'groups' : 'grades'} onGrade={() => open('exposition-notes')} />
          </div>
        </section>
      )}

      {section === 'attendance' && (
        <section className="space-y-4">
          {personId && <Link to={`/people/${personId}`} className="inline-block text-sm font-medium text-primary hover:underline">← Volver a la ficha de la persona</Link>}
          <SessionList />
        </section>
      )}

      {section === 'route' && (
        personId ? (
          <section className="space-y-4">
            <button type="button" onClick={() => open('route')} className="text-sm font-medium text-primary hover:underline">← Volver al avance general</button>
            <PersonProgressView selectedPersonId={personId} onPersonChange={(id) => open('route', id)} />
            <Link to={`/people/${personId}`} className="inline-block text-sm text-primary hover:underline">Abrir ficha completa de la persona</Link>
          </section>
        ) : (
          <StudentsProgressOverview onSelectPerson={(id) => open('route', id)} />
        )
      )}
    </div>
  )
}
