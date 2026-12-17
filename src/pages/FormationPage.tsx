import { ArrowLeft } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  EnrollmentManager,
  ExpositionManager,
  FormationHub,
  GradebookManager,
  PersonProgressView,
  StudentsProgressOverview,
} from '@/features/formation'
import { SessionList } from '@/features/attendance'
import { cn } from '@/lib/utils'
import { useActiveStudyCycle } from '@/features/formation/hooks/useStudyCycles'
import { useLocalRoute } from '@/features/formation/hooks/useEnrollment'

type Section = 'enrollment' | 'gradebook' | 'exposition-groups' | 'exposition-notes' | 'route' | 'attendance'

const SECTIONS: Section[] = ['enrollment', 'gradebook', 'exposition-groups', 'exposition-notes', 'route', 'attendance']

const TITLES: Record<Section, string> = {
  enrollment: 'Matrícula',
  gradebook: 'Notas',
  'exposition-groups': 'Exposiciones',
  'exposition-notes': 'Exposiciones',
  route: 'Avance en la ruta',
  attendance: 'Asistencia',
}

// Traduce los parámetros de URL antiguos (?section=evaluation&view=...) a una sección actual.
// Sin parámetros devuelve null: se muestra la pantalla de tarjetas.
function sectionFromParams(params: URLSearchParams): Section | null {
  const section = params.get('section')
  const view = params.get('view')
  if (section === 'attendance') return 'attendance'
  if (params.get('person') || section === 'students') return 'route'
  if (section === 'expositions' || (section === 'evaluation' && view === 'expositions')) return 'exposition-groups'
  if (section === 'evaluation' && view === 'gradebook') return 'gradebook'
  return SECTIONS.find((item) => item === section) ?? null
}

export function FormationPage() {
  const { data: activeCycle } = useActiveStudyCycle()
  const { data: currentRoute } = useLocalRoute()
  const [searchParams, setSearchParams] = useSearchParams()
  const section = sectionFromParams(searchParams)
  const personId = searchParams.get('person') ?? ''

  function open(next: Section, person?: string) {
    const params: Record<string, string> = { section: next }
    if (person) params.person = person
    setSearchParams(params)
  }

  const isExposition = section === 'exposition-groups' || section === 'exposition-notes'

  if (!section) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <header>
          <h1 className="text-3xl font-bold tracking-tight">Formación</h1>
          <p className="mt-1 text-sm text-muted-foreground">Ciclo en curso: {activeCycle?.name ?? 'ninguno'}{currentRoute ? ` · Ruta: ${currentRoute.name}` : ''}</p>
        </header>
        <FormationHub />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <Link to="/formation" className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-primary hover:underline">
          <ArrowLeft className="size-4" aria-hidden="true" /> Formación
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">{TITLES[section]}</h1>
      </header>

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
