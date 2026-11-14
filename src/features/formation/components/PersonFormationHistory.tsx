import { useStudyCycles } from '../hooks/useStudyCycles'
import { usePersonModuleHistory } from '../hooks/usePersonHistory'

type Props = { personId: string }

const STATUS_LABEL = {
  in_progress: 'En curso',
  completed: 'Completado',
  paused: 'Pausado',
  withdrawn: 'Retirado',
} as const

const RESULT_LABEL = { approved: 'Aprobado', reinforcement: 'Refuerzo' } as const

export function PersonFormationHistory({ personId }: Props) {
  const history = usePersonModuleHistory(personId)
  const cycles = useStudyCycles()
  const cycleName = new Map((cycles.data ?? []).map((cycle) => [cycle.id, cycle.name]))

  if (history.isLoading) return <div className="h-16 animate-pulse rounded-lg bg-muted" />
  if (history.isError) return <p role="alert" className="text-sm text-destructive">No se pudo cargar el historial de formación.</p>
  if (!history.data?.length) return <p className="text-sm text-muted-foreground">Aún no tiene manuales registrados.</p>

  return (
    <ul className="divide-y rounded-lg border">
      {history.data.map((item) => (
        <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div>
            <p className="text-sm font-medium">{item.formation_modules?.name ?? 'Manual'}</p>
            <p className="text-xs text-muted-foreground">
              {item.study_cycle_id ? cycleName.get(item.study_cycle_id) ?? 'Ciclo' : item.enrollment_type === 'historical' ? 'Formación previa' : 'Sin ciclo'}
              {' · '}
              {new Date(item.enrolled_at).toLocaleDateString('es')}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            {item.final_grade && <span className="font-semibold tabular-nums">{item.final_grade}</span>}
            {item.final_result && <span className="rounded-full bg-muted px-2.5 py-1">{RESULT_LABEL[item.final_result]}</span>}
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-primary">{STATUS_LABEL[item.status]}</span>
          </div>
        </li>
      ))}
    </ul>
  )
}
