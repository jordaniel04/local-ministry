import { useEffect, useMemo, useState } from 'react'
import { CircleAlert, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useModules } from '../hooks/useFormation'
import { useEvaluateModuleEnrollment, useModuleEnrollments } from '../hooks/useEnrollment'
import { useActiveStudyCycle, useStudyCycleModules } from '../hooks/useStudyCycles'
import { type AssessmentItem, useAssessmentComponents, useAssessmentItems, useAssessmentPlans, useAssessmentScoresForItems, useUpsertAssessmentScore } from '../hooks/useAssessment'
import { useLiveAttendanceGrade } from '../hooks/useModuleAttendanceGrade'
import { GradeResultBadge } from './GradeResultBadge'

const MANAGED_COMPONENTS = new Set(['attendance', 'exposition_group'])

export function GradebookManager() {
  const { data: plans = [] } = useAssessmentPlans()
  const { data: attempts } = useModuleEnrollments()
  const { data: activeCycle } = useActiveStudyCycle()
  const { data: cycleModules = [] } = useStudyCycleModules(activeCycle?.id ?? null)
  const cycleModuleIds = new Set(cycleModules.map((entry: { module_id: string }) => entry.module_id))
  const { data: allModules = [] } = useModules()
  const moduleOrder = new Map(allModules.map((module) => [module.id, module.order_index]))
  const cyclePlans = plans
    .filter((plan) => cycleModuleIds.has(plan.module_id))
    .sort((a, b) => (moduleOrder.get(a.module_id) ?? 0) - (moduleOrder.get(b.module_id) ?? 0))
  // Solo los manuales que se están cursando, en el orden de la ruta; si ninguno, todos.
  const withStudents = cyclePlans.filter((plan) => (attempts ?? []).some((attempt) => attempt.study_cycle_id === activeCycle?.id && attempt.module_id === plan.module_id && attempt.status === 'in_progress'))
  const currentPlans = withStudents.length > 0 ? withStudents : cyclePlans
  const upsertScore = useUpsertAssessmentScore()
  const evaluateModule = useEvaluateModuleEnrollment()
  const [planId, setPlanId] = useState('')
  const [scores, setScores] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')

  // Sin elección explícita se abre el primer manual del ciclo.
  const activePlanId = currentPlans.some((plan) => plan.id === planId) ? planId : (currentPlans[0]?.id ?? '')
  const selectedPlan = currentPlans.find((plan) => plan.id === activePlanId) ?? null
  const { data: components = [] } = useAssessmentComponents(activePlanId)
  const attendanceComponent = components.find((component) => component.component_key === 'attendance' && component.is_active)
  const { data: attendance } = useLiveAttendanceGrade(activeCycle?.id ?? '', attendanceComponent && selectedPlan?.is_active ? selectedPlan.module_id : '')
  const { data: items = [] } = useAssessmentItems(components.filter((component) => component.component_key !== 'attendance').map((component) => component.id))
  const { data: savedScores } = useAssessmentScoresForItems(items.map((item) => item.id))
  const participants = useMemo(() => (attempts ?? []).filter((attempt) => attempt.study_cycle_id === activeCycle?.id && attempt.module_id === selectedPlan?.module_id && attempt.status === 'in_progress'), [attempts, activeCycle?.id, selectedPlan?.module_id])
  const groups = components.map((component) => ({
    component,
    items: component === attendanceComponent ? [{
      id: component.id, component_id: component.id, title: component.name,
      max_score: Number(selectedPlan?.scale_max ?? 0), assessed_at: null, notes: null, is_active: true,
    }] : items.filter((item) => item.component_id === component.id),
  })).filter((group) => group.items.length)
  const attendanceRatios = useMemo(() => new Map(
    (attendance?.rows ?? []).filter((row) => row.grade !== null).map((row) => [
      row.enrollment_id, row.credited / (attendance?.session_count ?? 1),
    ]),
  ), [attendance])
  const managedItems = new Set(groups.filter((group) => MANAGED_COMPONENTS.has(group.component.component_key)).flatMap((group) => group.items.map((item) => item.id)))

  useEffect(() => { setScores({}) }, [activePlanId])
  useEffect(() => { setPlanId('') }, [activeCycle?.id])
  useEffect(() => {
    const next: Record<string, string> = {}
    const participantIds = new Set(participants.map((attempt) => attempt.id))
    for (const score of savedScores ?? []) if (participantIds.has(score.module_enrollment_id)) next[`${score.item_id}:${score.module_enrollment_id}`] = Number(score.score).toFixed(1)
    setScores(next)
  }, [savedScores, participants])

  const results = useMemo(() => participants.map((attempt) => {
    let weight = 0
    let progress = 0
    for (const component of components) {
      if (component.component_key === 'attendance') {
        const ratio = attendanceRatios.get(attempt.id)
        if (!component.is_active || ratio === undefined) continue
        weight += Number(component.weight)
        progress += ratio * Number(component.weight)
        continue
      }
      const componentItems = items.filter((item) => item.component_id === component.id)
      if (componentItems.length === 0) continue
      const values = componentItems.map((item) => scores[`${item.id}:${attempt.id}`]).filter((value): value is string => value !== undefined && value.trim() !== '')
      if (values.length !== componentItems.length) continue
      const average = componentItems.reduce((sum, item) => sum + Number(scores[`${item.id}:${attempt.id}`]) / Number(item.max_score), 0) / componentItems.length
      weight += Number(component.weight)
      progress += average * Number(component.weight)
    }
    return { attemptId: attempt.id, finalGrade: weight >= 99.999 ? Number(((progress / 100) * Number(selectedPlan?.scale_max ?? 0)).toFixed(2)) : null }
  }), [participants, components, items, scores, selectedPlan?.scale_max, attendanceRatios])

  const withFinal = results.filter((result) => result.finalGrade !== null).length
  const progressPct = participants.length ? Math.round((withFinal / participants.length) * 100) : 0

  async function save() {
    const entries = Object.entries(scores).filter(([key, value]) => value.trim() && !managedItems.has(key.split(':')[0]))
    try {
      for (const [key, value] of entries) {
        const [itemId, enrollmentId] = key.split(':')
        const item = items.find((candidate) => candidate.id === itemId)
        const score = Number(value)
        if (!item || !Number.isFinite(score) || score < 0 || score > Number(item.max_score)) { setMessage('Revisa las notas: cada una debe estar entre 0 y su nota máxima.'); return }
        await upsertScore.mutateAsync({ item_id: itemId, module_enrollment_id: enrollmentId, score })
      }
      let closed = 0
      for (const result of results) {
        const attempt = participants.find((candidate) => candidate.id === result.attemptId)
        if (!attempt || result.finalGrade === null) continue
        await evaluateModule.mutateAsync({ id: attempt.id, enrollment_id: attempt.enrollment_id, module_id: attempt.module_id, final_grade: result.finalGrade.toFixed(2), final_result: result.finalGrade >= Number(selectedPlan?.passing_score) ? 'approved' : 'reinforcement', evaluated_at: new Date().toISOString().slice(0, 10), evaluation_notes: 'Resultado calculado automáticamente desde el cuaderno de notas.' })
        closed += 1
      }
      setMessage(`${entries.length} ${entries.length === 1 ? 'nota guardada' : 'notas guardadas'}${closed ? ` · ${closed} resultados calculados` : ''}.`)
    } catch { setMessage('No se pudieron guardar las notas.') }
  }

  function setScore(itemId: string, attemptId: string, value: string) {
    setScores((current) => ({ ...current, [`${itemId}:${attemptId}`]: value }))
  }

  const saving = upsertScore.isPending || evaluateModule.isPending
  const passing = Number(selectedPlan?.passing_score ?? 0)
  const scaleMax = Number(selectedPlan?.scale_max ?? 0)
  const nameOf = (attempt: (typeof participants)[number]) => `${attempt.formation_enrollments?.people?.last_name ?? ''}, ${attempt.formation_enrollments?.people?.first_name ?? ''}`
  function displayScore(itemId: string, attemptId: string) {
    if (itemId !== attendanceComponent?.id) return scores[`${itemId}:${attemptId}`] ?? ''
    const ratio = attendanceRatios.get(attemptId)
    return ratio === undefined ? '' : String(Number((ratio * scaleMax).toFixed(2)))
  }
  // La nota final no se calcula hasta tener la asistencia completa; se avisa al lado del resultado.
  const attendanceHint = 'Para completar su nota debe estar completa la asistencia'
  function attendanceIndicator(attemptId: string) {
    if (!attendanceComponent || attendanceRatios.has(attemptId)) return null
    return (
      <span title={attendanceHint} className="inline-flex shrink-0 items-center text-warning-foreground">
        <CircleAlert className="size-4" aria-hidden="true" />
        <span className="sr-only">{attendanceHint}</span>
      </span>
    )
  }
  const inputClass ='h-12 w-full rounded-[10px] border border-input bg-background px-3 text-base font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-11 md:w-20 md:px-2 md:text-center md:text-sm'

  if (currentPlans.length === 0) {
    return <p className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">El ciclo en curso no tiene manuales con plan de notas. Defínelo en Administración → Plan de notas.</p>
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div role="group" aria-label="Manual" className="flex flex-1 flex-wrap gap-2">
          {currentPlans.map((plan) => (
            <button
              key={plan.id}
              type="button"
              aria-pressed={plan.id === activePlanId}
              onClick={() => { setPlanId(plan.id); setMessage('') }}
              className={cn('inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm md:min-h-10', plan.id === activePlanId ? 'bg-primary font-semibold text-primary-foreground' : 'bg-secondary text-secondary-foreground hover:bg-accent')}
            >
              {plan.formation_modules?.name}
            </button>
          ))}
        </div>
        <Button className="hidden h-11 px-5 md:inline-flex" onClick={() => void save()} disabled={saving || participants.length === 0}>Guardar notas</Button>
      </div>

      <div>
        <div className="mb-1.5 flex justify-between text-sm">
          <b>{withFinal} de {participants.length} con nota final</b>
          <span className="text-muted-foreground">{participants.length - withFinal} pendientes</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100} aria-label="Personas con nota final">
          <div className="h-full bg-primary" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {message && <p role="status" className="rounded-lg border bg-muted/40 px-4 py-3 text-sm">{message}</p>}

      {participants.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No hay participantes inscritos actualmente en este manual.</p>
      ) : (
        <>
          {/* Celular: una tarjeta por persona */}
          <div className="space-y-3 md:hidden">
            {participants.map((attempt) => {
              const result = results.find((value) => value.attemptId === attempt.id)
              const pending = result?.finalGrade == null
              return (
                <section key={attempt.id} aria-label={nameOf(attempt)} className="overflow-hidden rounded-2xl border bg-card">
                  <header className={cn('flex items-center justify-between gap-2 border-b px-4 py-3', pending ? 'bg-gold/10' : 'bg-secondary')}>
                    <h3 className="min-w-0 truncate font-semibold">{nameOf(attempt)}</h3>
                    <div className="flex shrink-0 items-center gap-2">
                      {pending && attendanceIndicator(attempt.id)}
                      <GradeResultBadge finalGrade={result?.finalGrade ?? null} passingScore={passing} scaleMax={scaleMax} />
                    </div>
                  </header>
                  <div className="grid grid-cols-2 gap-3 p-4">
                    {groups.flatMap((group) => group.items.map((item: AssessmentItem) => {
                      const managed = MANAGED_COMPONENTS.has(group.component.component_key)
                      const inputId = `grade-${attempt.id}-${item.id}`
                      return (
                        <div key={item.id} className="space-y-1 text-[13px] text-muted-foreground">
                          <label htmlFor={inputId} className="flex items-center gap-1">
                            {managed ? <>{group.component.name} · automática</> : <>{item.title} / {item.max_score}</>}
                          </label>
                          <div className="relative">
                            <input id={inputId} type="number" inputMode="decimal" min="0" max={item.max_score} step="0.1" disabled={managed} value={displayScore(item.id, attempt.id)} onChange={(event) => setScore(item.id, attempt.id, event.target.value)} placeholder={item.id === attendanceComponent?.id ? 'Pendiente' : '—'} className={cn(inputClass, managed && 'cursor-not-allowed border-transparent bg-secondary pl-8 text-secondary-foreground')} />
                            {managed && <Lock className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />}
                          </div>
                        </div>
                      )
                    }))}
                  </div>
                </section>
              )
            })}
          </div>

          {/* Escritorio: tabla con la columna de participante fija */}
          <div className="hidden overflow-hidden rounded-2xl border bg-card md:block">
            <p className="flex items-center gap-2 border-b px-5 py-3 text-sm text-muted-foreground"><Lock className="size-3.5" aria-hidden="true" />Asistencia y exposición grupal son automáticas; las demás notas se editan aquí.</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse text-sm">
                <thead>
                  <tr className="border-b bg-secondary">
                    <th rowSpan={2} className="sticky left-0 z-10 min-w-56 border-r bg-secondary px-5 py-3 text-left font-semibold">Participante</th>
                    {groups.map((group) => (
                      <th key={group.component.id} colSpan={group.items.length} className="border-r px-3 py-2.5 text-center font-semibold">
                        {group.component.name}<span className="ml-1 text-xs font-normal text-muted-foreground">{group.component.weight}%</span>
                        {MANAGED_COMPONENTS.has(group.component.component_key) && <Lock className="ml-1 inline size-3 text-muted-foreground" aria-label="Automática" />}
                      </th>
                    ))}
                    <th rowSpan={2} className="min-w-44 px-5 py-3 text-left font-semibold">Resultado</th>
                  </tr>
                  <tr className="border-b bg-secondary/60">
                    {groups.flatMap((group) => group.items.map((item: AssessmentItem) => (
                      <th key={item.id} className="min-w-28 border-r px-3 py-2 text-center text-[13px] font-medium">{item.title}<span className="mt-0.5 block text-xs font-normal text-muted-foreground">/ {item.max_score}</span></th>
                    )))}
                  </tr>
                </thead>
                <tbody>
                  {participants.map((attempt) => {
                    const result = results.find((value) => value.attemptId === attempt.id)
                    const pending = result?.finalGrade == null
                    return (
                      <tr key={attempt.id} className={cn('border-b last:border-b-0', pending && 'bg-gold/10')}>
                        <td className={cn('sticky left-0 z-10 border-r px-5 py-2 font-semibold', pending ? 'bg-gold/10' : 'bg-card')}>{nameOf(attempt)}</td>
                        {groups.flatMap((group) => group.items.map((item) => {
                          const managed = MANAGED_COMPONENTS.has(group.component.component_key)
                          return (
                            <td key={item.id} className="border-r p-1.5 text-center">
                              <input type="number" inputMode="decimal" min="0" max={item.max_score} step="0.1" disabled={managed} value={displayScore(item.id, attempt.id)} onChange={(event) => setScore(item.id, attempt.id, event.target.value)} placeholder={item.id === attendanceComponent?.id ? 'Pendiente' : '—'} aria-label={`${item.title} de ${attempt.formation_enrollments?.people?.first_name ?? 'participante'}`} className={cn(inputClass, managed && 'cursor-not-allowed border-transparent bg-secondary text-secondary-foreground')} />
                            </td>
                          )
                        }))}
                        <td className="px-5 py-2">
                          <div className="flex items-center gap-2">
                            <GradeResultBadge finalGrade={result?.finalGrade ?? null} passingScore={passing} scaleMax={scaleMax} />
                            {pending && attendanceIndicator(attempt.id)}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="sticky bottom-16 -mx-4 border-t bg-card p-3 md:hidden">
            <Button className="h-13 w-full text-base" onClick={() => void save()} disabled={saving}>Guardar notas</Button>
          </div>
        </>
      )}
    </section>
  )
}
