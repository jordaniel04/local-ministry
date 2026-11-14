import { useEffect, useMemo, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Clock, Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { useModules } from '../hooks/useFormation'
import { useModuleEnrollments, useCurrentModuleEnrollments } from '../hooks/useEnrollment'
import { useActiveStudyCycle } from '../hooks/useStudyCycles'
import {
  useAssessmentComponents,
  useAssessmentItems,
  useAssessmentPlans,
  useCreateExposition,
  useExpositionMembers,
  useExpositions,
  useModuleCycles,
  useUpdateExposition,
  useUpsertAssessmentScore,
} from '../hooks/useAssessment'

const personName = (person: { first_name: string; last_name: string } | null | undefined) =>
  person ? `${person.last_name}, ${person.first_name}` : 'Persona sin nombre'

const EXPOSITION_CRITERIA = [
  ['fidelity', 'Fidelidad al manual y a la Biblia', 30],
  ['clarity', 'Comprensión y claridad', 20],
  ['structure', 'Estructura y manejo del tiempo', 15],
  ['application', 'Aplicación pastoral y práctica', 15],
  ['teamwork', 'Participación y trabajo del grupo', 10],
  ['communication', 'Comunicación', 10],
] as const

function normalize(value: string) {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('es').trim()
}

function StatusChip({ presented, large = false }: { presented: boolean; large?: boolean }) {
  const Icon = presented ? Check : Clock
  return (
    <span className={cn(
      'inline-flex shrink-0 items-center gap-1.5 rounded-full font-semibold',
      large ? 'px-3 py-1 text-sm' : 'px-2.5 py-1 text-xs',
      presented ? 'bg-accent text-accent-foreground' : 'bg-gold/15 text-warning-foreground',
    )}>
      <Icon className="size-3.5" aria-hidden="true" />
      {presented ? 'Presentada' : 'Pendiente'}
    </span>
  )
}

type Props = {
  mode: 'groups' | 'grades'
  // Se llama al elegir un grupo desde la lista de grupos, para pasar a calificar.
  onGrade?: () => void
}

export function ExpositionManager({ mode, onGrade }: Props) {
  const { data: modules = [] } = useModules()
  const { data: attempts = [] } = useModuleEnrollments()
  const { data: activeCycle } = useActiveStudyCycle()
  const { data: plans = [] } = useAssessmentPlans()
  const createExposition = useCreateExposition()
  const updateExposition = useUpdateExposition()
  const saveScore = useUpsertAssessmentScore()

  const [moduleId, setModuleId] = useState('')
  const { data: currentModuleAttempts = [] } = useCurrentModuleEnrollments(moduleId)
  const [cycleId, setCycleId] = useState('')
  const [title, setTitle] = useState('')
  const [plannedAt, setPlannedAt] = useState('')
  const [query, setQuery] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [selectedExposureId, setSelectedExposureId] = useState('')
  const [rubricScores, setRubricScores] = useState<Record<string, string>>({})
  const [observations, setObservations] = useState('')
  const [message, setMessage] = useState('')
  const [editingEvaluation, setEditingEvaluation] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [createFailed, setCreateFailed] = useState(false)

  const selectedModule = modules.find((module) => module.id === moduleId)
  const { data: cycles = [] } = useModuleCycles(moduleId)
  const { data: allExpositions = [] } = useExpositions(moduleId)
  const expositions = allExpositions.filter((item) => item.study_cycle_id === activeCycle?.id)
  const selectedExposure = expositions.find((item) => item.id === selectedExposureId)
  const locked = selectedExposure?.status === 'presented' && !editingEvaluation
  const { data: members = [] } = useExpositionMembers(selectedExposureId)
  const selectedPlan = plans.find((plan) => plan.module_id === moduleId && plan.is_active)
  const componentIds = useMemo(
    () => selectedPlan ? [] : [],
    [selectedPlan],
  )
  const { data: components = [] } = useAssessmentComponents(selectedPlan?.id ?? '')
  const expositionComponent = components.find((component) => component.component_key === 'exposition_group')
  const { data: items = [] } = useAssessmentItems(expositionComponent ? [expositionComponent.id] : componentIds)

  const participants = (currentModuleAttempts.length > 0
    ? currentModuleAttempts
    : attempts.filter((attempt) => attempt.module_id === moduleId && attempt.status === 'in_progress'))
    .filter((attempt) => attempt.study_cycle_id === activeCycle?.id)
  const modulesWithParticipants = useMemo(
    () => modules.filter((module) => attempts.some((attempt) => attempt.study_cycle_id === activeCycle?.id && attempt.module_id === module.id && attempt.status === 'in_progress')),
    [attempts, modules, activeCycle?.id],
  )
  const visibleParticipants = participants.filter((attempt) =>
    normalize(personName(attempt.formation_enrollments?.people)).includes(normalize(query)))

  useEffect(() => {
    setEditingEvaluation(false)
    if (!modulesWithParticipants.some((module) => module.id === moduleId)) setModuleId(modulesWithParticipants[0]?.id ?? '')
  }, [moduleId, modulesWithParticipants])

  useEffect(() => {
    setCycleId(cycles[0]?.id ?? '')
    setSelectedIds([])
    setSelectedExposureId('')
  }, [moduleId, cycles])

  useEffect(() => {
    setRubricScores(Object.fromEntries(EXPOSITION_CRITERIA.map(([key]) => {
      const stored = selectedExposure?.rubric_scores?.[key]
      const normalized = stored == null ? null : stored > 20 ? stored / 5 : stored
      return [key, normalized == null ? '' : normalized.toFixed(1)]
    })))
    setObservations(selectedExposure?.group_observations ?? '')
  }, [selectedExposure])

  const toggleParticipant = (id: string) => {
    setSelectedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  }

  const updateRubricScore = (key: string, value: string) => {
    const normalized = value.replace(',', '.')
    if (normalized !== '' && !/^\d{0,2}(\.\d?)?$/.test(normalized)) return
    const numeric = Number(normalized)
    if (Number.isFinite(numeric) && numeric > 20) {
      setRubricScores((current) => ({ ...current, [key]: '20.0' }))
      return
    }
    setRubricScores((current) => ({ ...current, [key]: normalized }))
  }

  function resetCreateForm() {
    setSelectedIds([])
    setTitle('')
    setPlannedAt('')
    setQuery('')
    setCreateFailed(false)
  }

  function handleDialogChange(next: boolean) {
    if (!next) resetCreateForm()
    setDialogOpen(next)
  }

  const handleCreateExposition = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!moduleId || !cycleId || !activeCycle || selectedIds.length === 0) return
    const fallbackName = title.trim() || `Exposición ${expositions.length + 1}`
    try {
      await createExposition.mutateAsync({
        module_id: moduleId,
        cycle_id: cycleId,
        study_cycle_id: activeCycle.id,
        group_name: fallbackName,
        title: title.trim() || null,
        planned_at: plannedAt || null,
        member_ids: selectedIds,
      })
    } catch {
      setCreateFailed(true)
      return
    }
    setSelectedExposureId('')
    resetCreateForm()
    setDialogOpen(false)
    setMessage('Grupo creado. Ya puedes calificarlo.')
  }

  const saveEvaluation = async () => {
    if (!selectedExposure) return
    if (selectedExposure.status === 'presented' && !editingEvaluation) {
      setMessage('La evaluación ya está presentada. Activa edición para modificarla.')
      return false
    }
    const numericRubric = Object.fromEntries(Object.entries(rubricScores).filter(([, value]) => value.trim() !== '').map(([key, value]) => [key, Number(value)])) as Record<string, number>
    if (Object.values(numericRubric).some((value) => !Number.isFinite(value) || value < 0 || value > 20)) { setMessage('Cada criterio debe tener una nota entre 0 y 20.'); return false }
    const complete = EXPOSITION_CRITERIA.every(([key]) => numericRubric[key] !== undefined)
    const weighted = complete ? EXPOSITION_CRITERIA.reduce((total, [key, , weight]) => total + (numericRubric[key] * weight) / 100, 0) : null
    const numericScore = weighted == null ? null : Number(weighted.toFixed(1))
    await updateExposition.mutateAsync({
      id: selectedExposure.id,
      module_id: selectedExposure.module_id,
      group_score: numericScore,
      rubric_scores: numericRubric,
      group_observations: observations.trim() || null,
    })
    if (selectedExposure.status === 'presented') setEditingEvaluation(false)
    setMessage('Avance guardado. Puedes completar los criterios más adelante.')
    return numericScore
  }

  const markPresented = async () => {
    if (!selectedExposure) return
    const numericScore = await saveEvaluation()
    if (numericScore === false) return
    if (typeof numericScore === 'number' && selectedPlan && expositionComponent && items[0]) {
      const converted = (numericScore / selectedPlan.scale_max) * items[0].max_score
      for (const member of members) {
        await saveScore.mutateAsync({ item_id: items[0].id, module_enrollment_id: member.module_enrollment_id, score: converted, feedback: observations.trim() || null })
      }
      setMessage('Evaluación guardada y nota grupal enviada al cuaderno de notas.')
    } else if (typeof numericScore === 'number') {
      setMessage('Evaluación guardada. Para enviarla al cuaderno agrega “Exposición grupal” al plan de notas.')
    } else {
      setMessage('Evaluación guardada sin nota. Puedes añadirla cuando la tengas.')
    }
    await updateExposition.mutateAsync({ id: selectedExposure.id, module_id: selectedExposure.module_id, status: 'presented', presented_at: new Date().toISOString() })
    setEditingEvaluation(false)
  }

  // ───── Pantalla de calificación ─────
  if (mode === 'grades' && selectedExposure) {
    const isSaving = updateExposition.isPending || saveScore.isPending
    const complete = EXPOSITION_CRITERIA.every(([key]) => rubricScores[key]?.trim())
    const calculated = complete
      ? EXPOSITION_CRITERIA.reduce((total, [key, , weight]) => total + (Number(rubricScores[key]) * weight) / 100, 0).toFixed(1)
      : null
    const cycleName = cycles.find((cycle) => cycle.id === selectedExposure.cycle_id)?.name ?? 'Ciclo'

    return (
      <section className="space-y-5 pb-44 md:pb-0">
        <button type="button" onClick={() => setSelectedExposureId('')} className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 font-semibold text-primary hover:bg-secondary">
          <ChevronLeft className="size-5" aria-hidden="true" /> Grupos
        </button>

        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">{selectedModule?.name} · {cycleName}</p>
            <h2 className="mt-0.5 text-2xl font-bold">{selectedExposure.group_name}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">{selectedExposure.title || 'Sin tema indicado'} · {members.length} integrantes</p>
          </div>
          <StatusChip presented={selectedExposure.status === 'presented'} large />
        </header>

        <div className="grid gap-5 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] md:items-start md:gap-7">
          <section aria-label="Criterios" className="order-2 overflow-hidden rounded-2xl border md:order-1">
            <div className="flex items-baseline justify-between bg-secondary px-4 py-3 md:px-5">
              <h3 className="font-semibold">Evaluación grupal</h3>
              <span className="text-sm text-muted-foreground">0–20 por criterio</span>
            </div>
            <ul>
              {EXPOSITION_CRITERIA.map(([key, label, weight]) => (
                <li key={key} className="border-b last:border-b-0">
                  <label className="flex items-center gap-3 px-4 py-2.5 md:px-5">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold md:font-medium">{label}</span>
                      <span className="text-xs text-muted-foreground">Peso {weight}%</span>
                    </span>
                    <input
                      type="number" inputMode="decimal" min="0" max="20" step="0.1"
                      value={rubricScores[key] ?? ''}
                      onChange={(event) => updateRubricScore(key, event.target.value)}
                      disabled={locked}
                      placeholder="—"
                      aria-label={`${label}, nota de 0 a 20`}
                      className="h-12 w-24 rounded-lg border border-input bg-background px-3 text-right text-base font-semibold disabled:opacity-60 md:h-11"
                    />
                  </label>
                </li>
              ))}
            </ul>
          </section>

          <div className="order-1 space-y-5 md:order-2">
            <section aria-label="Nota calculada" className="flex items-baseline justify-between gap-3 rounded-2xl border bg-secondary px-5 py-4">
              <div>
                <p className="text-sm font-semibold text-muted-foreground">Nota calculada</p>
                <p className="mt-0.5 text-sm text-muted-foreground">Escala del plan: {selectedPlan?.scale_max ?? 20}</p>
              </div>
              <p className={cn('font-bold tracking-tight text-primary', calculated ? 'text-4xl md:text-5xl' : 'text-xl')}>{calculated ?? 'Pendiente'}</p>
            </section>

            <section className="space-y-2">
              <h3 className="font-semibold">Observaciones</h3>
              <textarea
                value={observations}
                onChange={(event) => setObservations(event.target.value)}
                disabled={locked}
                placeholder="Aciertos, correcciones y próximos pasos…"
                className="min-h-28 w-full rounded-xl border border-input bg-background px-3.5 py-3 text-base disabled:opacity-60"
              />
            </section>

            <section className="order-3 space-y-2">
              <h3 className="font-semibold">Integrantes ({members.length})</h3>
              <div className="flex flex-wrap gap-2">
                {members.map((member) => (
                  <span key={member.module_enrollment_id} className="rounded-full bg-secondary px-3 py-1.5 text-sm">
                    {personName(member.formation_module_enrollments?.formation_enrollments?.people)}
                  </span>
                ))}
              </div>
            </section>

            {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}

            <div className="fixed inset-x-0 bottom-16 z-30 flex flex-col gap-2 border-t bg-background p-3 md:static md:flex-row md:border-0 md:p-0">
              {locked ? (
                <Button type="button" variant="outline" className="h-12 flex-1 md:h-11" onClick={() => setEditingEvaluation(true)}>Editar evaluación</Button>
              ) : (
                <>
                  <Button type="button" className="h-13 text-base md:h-11 md:flex-1 md:text-sm" onClick={() => void markPresented()} disabled={isSaving}>
                    {isSaving ? 'Guardando…' : 'Guardar y marcar presentada'}
                  </Button>
                  <Button type="button" variant="outline" className="h-12 md:h-11" onClick={() => void saveEvaluation()} disabled={isSaving}>
                    Guardar avance
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    )
  }

  // ───── Lista de grupos ─────
  const dateFormatter = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' })

  return (
    <section className="space-y-5">
      {modulesWithParticipants.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">No hay manuales con participantes en el ciclo activo.</p>
      ) : (
        <>
          <div role="group" aria-label="Manual" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
            {modulesWithParticipants.map((module) => (
              <button
                key={module.id}
                type="button"
                aria-pressed={module.id === moduleId}
                onClick={() => setModuleId(module.id)}
                className={cn(
                  'inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm',
                  module.id === moduleId ? 'bg-primary font-semibold text-primary-foreground' : 'bg-secondary text-secondary-foreground',
                )}
              >
                {module.name}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{mode === 'groups' ? 'Grupos de exposición' : 'Grupos para calificar'}</h2>
            <Button type="button" onClick={() => setDialogOpen(true)} disabled={cycles.length === 0}>
              <Plus className="size-4" aria-hidden="true" /> Crear grupo
            </Button>
          </div>

          {cycles.length === 0 && (
            <p className="text-sm text-warning-foreground">Este manual todavía no tiene ciclos activos. Registra primero el ciclo desde Matrícula.</p>
          )}
          {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}

          {expositions.length === 0 ? (
            <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">Todavía no hay grupos registrados para este manual.</p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {expositions.map((exposition) => {
                const presented = exposition.status === 'presented'
                return (
                  <li key={exposition.id}>
                    <button
                      type="button"
                      onClick={() => { setSelectedExposureId(exposition.id); if (mode === 'groups') onGrade?.() }}
                      className="flex min-h-24 w-full flex-col gap-2 rounded-2xl border bg-card p-4 text-left transition hover:border-primary/50"
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span className="min-w-0">
                          <span className="block truncate text-base font-semibold">{exposition.group_name}</span>
                          <span className="mt-0.5 block text-sm text-muted-foreground">
                            {exposition.title || 'Sin tema'}
                            {exposition.planned_at ? ` · ${dateFormatter.format(new Date(`${exposition.planned_at}T12:00:00`))}` : ''}
                          </span>
                        </span>
                        <StatusChip presented={presented} />
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-sm font-semibold text-primary">
                        {presented ? 'Ver evaluación' : 'Calificar'} <ChevronRight className="size-4" aria-hidden="true" />
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      <Dialog open={dialogOpen} onOpenChange={handleDialogChange}>
        <DialogContent showCloseButton={false} className="flex h-[min(92dvh,760px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
          <form onSubmit={handleCreateExposition} className="flex min-h-0 flex-1 flex-col">
            <DialogHeader className="space-y-1 border-b p-4">
              <DialogTitle className="text-lg">Crear grupo</DialogTitle>
              <DialogDescription>{selectedModule?.name}</DialogDescription>
            </DialogHeader>

            <div className="space-y-3 p-4">
              {cycles.length > 1 && (
                <label className="block text-sm font-semibold">
                  Ciclo del manual
                  <select value={cycleId} onChange={(event) => setCycleId(event.target.value)} className="mt-1.5 h-12 w-full rounded-lg border border-input bg-background px-3 text-base font-normal">
                    {cycles.map((cycle) => <option key={cycle.id} value={cycle.id}>{cycle.name}</option>)}
                  </select>
                </label>
              )}
              <div className="grid gap-3 sm:grid-cols-[1fr_9.5rem]">
                <label className="block text-sm font-semibold">
                  Tema o lección
                  <Input value={title} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setTitle(event.target.value)} placeholder="Opcional" className="mt-1.5 h-12" />
                </label>
                <label className="block text-sm font-semibold">
                  Fecha
                  <Input type="date" value={plannedAt} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setPlannedAt(event.target.value)} className="mt-1.5 h-12" />
                </label>
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input value={query} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setQuery(event.target.value)} placeholder="Buscar integrantes…" aria-label="Buscar integrantes" autoComplete="off" spellCheck={false} className="h-12 pl-10" />
              </div>
            </div>

            <ul className="min-h-0 flex-1 overflow-y-auto border-t">
              {visibleParticipants.length === 0 ? (
                <li className="p-8 text-center text-sm text-muted-foreground">No se encontraron personas.</li>
              ) : visibleParticipants.map((attempt) => {
                const checked = selectedIds.includes(attempt.id)
                return (
                  <li key={attempt.id} className="border-b last:border-b-0">
                    <label className={cn('flex min-h-14 cursor-pointer items-center gap-3.5 px-4 hover:bg-muted/40', checked && 'bg-secondary')}>
                      <input type="checkbox" checked={checked} onChange={() => toggleParticipant(attempt.id)} className="size-6 shrink-0 accent-primary" />
                      <span className="min-w-0 flex-1 truncate text-base font-semibold">{personName(attempt.formation_enrollments?.people)}</span>
                    </label>
                  </li>
                )
              })}
            </ul>

            <div className="space-y-2 border-t p-3">
              {createFailed && <p role="alert" className="text-sm text-destructive">No se pudo crear el grupo. Inténtalo de nuevo.</p>}
              <div className="flex gap-2">
                <Button type="button" variant="outline" className="h-13" onClick={() => handleDialogChange(false)}>Cancelar</Button>
                <Button type="submit" className="h-13 flex-1 text-base" disabled={createExposition.isPending || !cycleId || selectedIds.length === 0}>
                  {selectedIds.length === 0 ? 'Elige al menos una persona' : `Crear grupo con ${selectedIds.length} ${selectedIds.length === 1 ? 'persona' : 'personas'}`}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  )
}
