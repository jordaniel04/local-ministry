import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { useConfirm } from '@/components/useConfirm'
import { Button } from '@/components/ui/button'
import { usePeople } from '@/features/people/hooks/usePeople'
import { cn } from '@/lib/utils'
import { useModules } from '../hooks/useFormation'
import { useLocalRoute, useModuleEnrollments, useStartModuleEnrollments, useUpdateModuleEnrollment, useWithdrawModuleEnrollment } from '../hooks/useEnrollment'
import { useActiveStudyCycle, useStudyCycleModules } from '../hooks/useStudyCycles'
import { AttemptRow, type EnrollmentType } from './AttemptRow'
import { EnrollDialog } from './EnrollDialog'
import { HistoricalTrainingPanel } from './HistoricalTrainingPanel'

export function EnrollmentManager() {
  const { data: people } = usePeople()
  const { data: modules } = useModules()
  const { data: route } = useLocalRoute()
  const { data: activeCycle } = useActiveStudyCycle()
  const { data: cycleModules = [] } = useStudyCycleModules(activeCycle?.id ?? null)
  const { data: attempts, isLoading, error } = useModuleEnrollments()
  const createEnrollments = useStartModuleEnrollments()
  const updateEnrollment = useUpdateModuleEnrollment()
  const withdrawEnrollment = useWithdrawModuleEnrollment()
  const confirm = useConfirm()

  const [view, setView] = useState<'current' | 'history'>('current')
  const [moduleId, setModuleId] = useState('')
  const [status, setStatus] = useState<'in_progress' | 'completed'>('in_progress')
  const [enrollOpen, setEnrollOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingType, setEditingType] = useState<EnrollmentType>('standard')
  const [message, setMessage] = useState('')

  const activePeople = useMemo(
    () => (people ?? []).filter((person) => person.is_active).sort((a, b) => `${a.last_name} ${a.first_name}`.localeCompare(`${b.last_name} ${b.first_name}`, 'es')),
    [people]
  )
  const cycleModuleIds = new Set(cycleModules.map((entry: { module_id: string }) => entry.module_id))
  const activeModules = (modules ?? []).filter((module) => module.is_active && cycleModuleIds.has(module.id))
  const selectedModuleId = activeModules.some((module) => module.id === moduleId) ? moduleId : (activeModules[0]?.id ?? '')
  const selectedModule = activeModules.find((module) => module.id === selectedModuleId) ?? null

  const cycleAttempts = (attempts ?? []).filter((attempt) => attempt.study_cycle_id === activeCycle?.id)
  const inModule = (id: string, wanted: 'in_progress' | 'completed') => cycleAttempts.filter((attempt) => attempt.module_id === id && attempt.status === wanted)
  const current = inModule(selectedModuleId, 'in_progress')
  const completed = inModule(selectedModuleId, 'completed')
  const shown = status === 'in_progress' ? current : completed
  const unavailableIds = new Set(current.map((attempt) => attempt.formation_enrollments?.person_id).filter((id): id is string => Boolean(id)))

  async function enroll(personIds: string[], enrollmentType: EnrollmentType) {
    if (!route || !selectedModuleId || personIds.length === 0) return false
    try {
      await createEnrollments.mutateAsync({ person_ids: personIds, route_id: route.id, module_id: selectedModuleId, enrollment_type: enrollmentType })
      setMessage(`${personIds.length} ${personIds.length === 1 ? 'persona inscrita' : 'personas inscritas'} en ${selectedModule?.name ?? 'el manual'}.`)
      return true
    } catch {
      return false
    }
  }

  async function saveType(id: string) {
    try {
      await updateEnrollment.mutateAsync({ id, enrollment_type: editingType })
      setEditingId(null)
      setMessage('Tipo de participación actualizado.')
    } catch {
      setMessage('No se pudo actualizar el tipo de participación.')
    }
  }

  async function withdraw(attempt: { id: string; enrollment_id: string }) {
    const accepted = await confirm({
      title: '¿Retirar a esta persona de este módulo?',
      description: 'El historial se conservará y podrá inscribirse nuevamente.',
      confirmLabel: 'Retirar',
    })
    if (!accepted) return
    try {
      await withdrawEnrollment.mutateAsync({ id: attempt.id, enrollment_id: attempt.enrollment_id })
      setMessage('Participación retirada. El historial se conservó.')
    } catch {
      setMessage('No se pudo retirar la participación.')
    }
  }

  if (view === 'history') {
    return (
      <section className="space-y-5">
        <button type="button" onClick={() => setView('current')} className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline">← Volver a las inscripciones</button>
        {message && <p role="status" className="rounded-lg border bg-muted/40 px-4 py-3 text-sm">{message}</p>}
        <HistoricalTrainingPanel onMessage={setMessage} />
      </section>
    )
  }

  return (
    <section className="space-y-4">
      {message && <p role="status" className="rounded-lg border bg-muted/40 px-4 py-3 text-sm">{message}</p>}
      {error && <p role="alert" className="text-sm text-destructive">No se pudieron cargar las inscripciones.</p>}

      {activeModules.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">El ciclo en curso aún no tiene manuales seleccionados.</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-[260px_minmax(0,1fr)] md:items-start">
          <div role="group" aria-label="Manuales del ciclo" className="flex flex-wrap gap-2 md:flex-col md:gap-0 md:overflow-hidden md:rounded-xl md:border md:p-0">
            {activeModules.map((module) => {
              const active = module.id === selectedModuleId
              const count = inModule(module.id, 'in_progress').length
              return (
                <button
                  key={module.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => { setModuleId(module.id); setEditingId(null) }}
                  className={cn(
                    'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm transition-colors',
                    'md:min-h-14 md:justify-between md:rounded-none md:border-l-[3px] md:px-4 md:text-left',
                    active ? 'bg-primary font-semibold text-primary-foreground md:border-primary md:bg-accent md:text-accent-foreground' : 'bg-secondary text-secondary-foreground hover:bg-accent md:border-transparent md:bg-transparent md:hover:bg-muted/50'
                  )}
                >
                  <span className="whitespace-nowrap md:whitespace-normal">{module.name}</span>
                  <span className={cn('rounded-full px-2 py-0.5 text-xs font-bold', active ? 'bg-primary-foreground/20 md:bg-background' : 'bg-background')}>{count}</span>
                </button>
              )
            })}
          </div>

          <div className="space-y-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-xl font-bold">{selectedModule?.name}</h2>
                <p className="text-sm text-muted-foreground">{current.length} en curso · {completed.length} terminados</p>
              </div>
              <Button className="h-13 gap-2 text-base md:h-11 md:text-sm" disabled={!route} onClick={() => setEnrollOpen(true)}>
                <Plus aria-hidden="true" />Inscribir personas
              </Button>
            </div>

            <div role="group" aria-label="Estado de la participación" className="flex rounded-xl bg-muted p-1 md:inline-flex">
              {([['in_progress', `En curso (${current.length})`], ['completed', `Terminados (${completed.length})`]] as const).map(([value, label]) => (
                <button key={value} type="button" aria-pressed={status === value} onClick={() => setStatus(value)} className={cn('min-h-11 flex-1 rounded-lg px-5 text-sm md:min-h-10', status === value ? 'bg-background font-semibold shadow-sm' : 'text-muted-foreground')}>
                  {label}
                </button>
              ))}
            </div>

            {status === 'in_progress' && (
              <p className="text-sm text-muted-foreground">
                Pasan a <b className="font-semibold text-foreground">Terminados</b> solos: en Notas, cuando tienen todas sus notas y su promedio llega al mínimo del plan, al guardar.
              </p>
            )}

            {isLoading ? (
              <div className="h-24 animate-pulse rounded-xl bg-muted" />
            ) : shown.length === 0 ? (
              <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                {status === 'in_progress' ? 'Todavía no hay personas en curso en este manual.' : 'Todavía no hay personas que hayan terminado este manual.'}
              </p>
            ) : (
              <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
                {shown.map((attempt) => (
                  <AttemptRow
                    key={attempt.id}
                    attempt={attempt}
                    editable={status === 'in_progress'}
                    editing={editingId === attempt.id}
                    editingType={editingType}
                    onEditingTypeChange={setEditingType}
                    onStartEdit={() => { setEditingId(attempt.id); setEditingType((attempt.enrollment_type as EnrollmentType) || 'standard') }}
                    onSaveType={() => void saveType(attempt.id)}
                    onCancelEdit={() => setEditingId(null)}
                    onWithdraw={() => void withdraw(attempt)}
                  />
                ))}
              </ul>
            )}

            <button type="button" onClick={() => setView('history')} className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline">Registrar formación previa →</button>
          </div>
        </div>
      )}

      <EnrollDialog
        open={enrollOpen}
        onOpenChange={setEnrollOpen}
        moduleName={selectedModule?.name ?? ''}
        people={activePeople}
        unavailableIds={unavailableIds}
        pending={createEnrollments.isPending}
        onEnroll={enroll}
      />
    </section>
  )
}
