import { useState } from 'react'
import { History } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { usePeople } from '@/features/people/hooks/usePeople'
import { cn } from '@/lib/utils'
import { useAssessmentPlans } from '../hooks/useAssessment'
import { useModules } from '../hooks/useFormation'
import {
  type HistoricalCompletion,
  type NextDestination,
  useHistoricalModuleCompletions,
  useLocalRoute,
  useModuleEnrollments,
  useRegisterHistoricalCompletion,
  useWithdrawModuleEnrollment,
} from '../hooks/useEnrollment'
import { useRouteModules } from '../hooks/useRoutes'
import { DESTINATION_LABELS } from '../validationLabels'
import { CompletionCard } from './CompletionCard'

type ValidationResult = 'validated' | 'reinforcement' | 'accompaniment'

// Convierte «15», «15/20» o «7,5/10» a la escala del plan para sugerir el resultado.
function normalizedScore(text: string, scale: number): number | null {
  const match = text.trim().match(/^(\d+(?:[.,]\d+)?)\s*(?:\/\s*(\d+(?:[.,]\d+)?))?$/)
  if (!match) return null
  const value = Number(match[1].replace(',', '.'))
  const outOf = match[2] ? Number(match[2].replace(',', '.')) : scale
  return outOf > 0 ? (value / outOf) * scale : null
}

export function HistoricalTrainingPanel({ onMessage }: { onMessage: (message: string) => void }) {
  const { data: people } = usePeople()
  const { data: modules } = useModules()
  const { data: route } = useLocalRoute()
  const { data: routeModules = [] } = useRouteModules(route?.id ?? null)
  const { data: completions } = useHistoricalModuleCompletions(route?.id ?? null)
  const { data: plans = [] } = useAssessmentPlans()
  const { data: attempts = [] } = useModuleEnrollments()
  const registerCompletion = useRegisterHistoricalCompletion()
  const withdraw = useWithdrawModuleEnrollment()
  const [personId, setPersonId] = useState('')
  const [moduleId, setModuleId] = useState('')
  const [date, setDate] = useState('')
  const [notes, setNotes] = useState('')
  const [grade, setGrade] = useState('')
  const [validateNow, setValidateNow] = useState(false)
  const [validationScore, setValidationScore] = useState('')
  const [validationResult, setValidationResult] = useState<ValidationResult>('validated')
  const [resultTouched, setResultTouched] = useState(false)
  const [validationDate, setValidationDate] = useState('')
  const [validationNotes, setValidationNotes] = useState('')
  const [destination, setDestination] = useState<NextDestination | ''>('')
  const [leaveCurrent, setLeaveCurrent] = useState(true)
  const [onlyPending, setOnlyPending] = useState(false)

  const activePeople = (people ?? []).filter((person) => person.is_active)
  const routeModuleIds = new Set(routeModules.map((item) => item.module_id))
  const activeModules = (modules ?? []).filter((module) => module.is_active && routeModuleIds.has(module.id))
  const plan = plans.find((item) => item.module_id === moduleId && item.is_active)
  const passing = Number(plan?.passing_score ?? 12)
  const scale = Number(plan?.scale_max ?? 20)
  // Si la persona está cursando ahora este manual, al validarla sale del cuaderno de notas.
  const currentAttempt = attempts.find((attempt) =>
    attempt.formation_enrollments?.person_id === personId && attempt.module_id === moduleId && attempt.status === 'in_progress')

  const all = (completions ?? []) as HistoricalCompletion[]
  const pendingCertificates = all.filter((item) => item.validation_result === 'validated' && !item.certificate_delivered_on).length
  const visible = onlyPending ? all.filter((item) => item.validation_result === 'validated' && !item.certificate_delivered_on) : all

  function changeScore(value: string) {
    setValidationScore(value)
    if (resultTouched) return
    const score = normalizedScore(value, scale)
    if (score !== null) setValidationResult(score >= passing ? 'validated' : 'reinforcement')
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!route || !personId || !moduleId) return
    try {
      await registerCompletion.mutateAsync({
        person_id: personId,
        route_id: route.id,
        module_id: moduleId,
        observed_at: date || null,
        notes: notes || 'Culminado antes del periodo actual.',
        historical_grade: grade || null,
        validation_score: validateNow ? validationScore || null : null,
        validation_result: validateNow ? validationResult : null,
        validation_date: validateNow ? validationDate || new Date().toISOString().slice(0, 10) : null,
        validation_notes: validateNow ? validationNotes || null : null,
        ...(validateNow ? { next_destination: validationResult === 'validated' ? destination || null : null } : {}),
      })
      if (validateNow && validationResult === 'validated' && leaveCurrent && currentAttempt) {
        await withdraw.mutateAsync({ id: currentAttempt.id, enrollment_id: currentAttempt.enrollment_id })
      }
      setPersonId('')
      setModuleId('')
      setDate('')
      setNotes('')
      setGrade('')
      setValidateNow(false)
      setValidationScore('')
      setValidationResult('validated')
      setResultTouched(false)
      setValidationDate('')
      setValidationNotes('')
      setDestination('')
      setLeaveCurrent(true)
      onMessage('La formación previa quedó registrada.')
    } catch {
      onMessage('No se pudo registrar la formación previa.')
    }
  }

  const field = 'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm'

  return (
    <>
      <div className="rounded-2xl border bg-card p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-gold/15 p-2 text-warning-foreground"><History className="size-5" /></div>
          <div>
            <h2 className="font-semibold">Registrar formación previa</h2>
            <p className="mt-1 text-sm text-muted-foreground">Para una persona que culminó el módulo antes del periodo actual. Si solo rinde el examen de alineación, registra también la validación.</p>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="mt-5 grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium">Persona
            <select value={personId} onChange={(event) => setPersonId(event.target.value)} className={field} required>
              <option value="">Seleccionar persona...</option>
              {activePeople.map((person) => <option key={person.id} value={person.id}>{person.last_name}, {person.first_name}</option>)}
            </select>
          </label>
          <label className="space-y-1.5 text-sm font-medium">Módulo culminado
            <select value={moduleId} onChange={(event) => setModuleId(event.target.value)} className={field} required>
              <option value="">Seleccionar módulo...</option>
              {activeModules.map((module) => <option key={module.id} value={module.id}>{module.name}</option>)}
            </select>
          </label>
          <label className="space-y-1.5 text-sm font-medium">Fecha de culminación (opcional)
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className={field} />
          </label>
          <label className="space-y-1.5 text-sm font-medium">Nota anterior (opcional)
            <input value={grade} onChange={(event) => setGrade(event.target.value)} placeholder="Ejemplo: 16/20" className={field} />
          </label>
          <label className="space-y-1.5 text-sm font-medium sm:col-span-2">Observación (opcional)
            <input value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Fuente o contexto del registro..." className={field} />
          </label>
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border bg-muted/30 p-3 text-sm font-medium sm:col-span-2">
            <input type="checkbox" checked={validateNow} onChange={(event) => setValidateNow(event.target.checked)} className="size-4 accent-primary" />
            También registrar la validación de conocimientos (examen de alineación)
          </label>
          {validateNow && (
            <div className="grid gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4 sm:col-span-2 sm:grid-cols-2">
              <label className="space-y-1.5 text-sm font-medium">Nota del examen
                <input value={validationScore} onChange={(event) => changeScore(event.target.value)} placeholder={`Ejemplo: 15/${scale}`} className={field} />
              </label>
              <label className="space-y-1.5 text-sm font-medium">Resultado
                <select value={validationResult} onChange={(event) => { setResultTouched(true); setValidationResult(event.target.value as ValidationResult) }} className={field}>
                  <option value="validated">Validado</option>
                  <option value="reinforcement">Necesita refuerzo</option>
                  <option value="accompaniment">Requiere acompañamiento</option>
                </select>
                {!resultTouched && validationScore && <span className="block text-xs font-normal text-muted-foreground">Sugerido por la nota (mínimo {passing} de {scale}). Puedes cambiarlo.</span>}
              </label>
              <label className="space-y-1.5 text-sm font-medium">Fecha del examen
                <input type="date" value={validationDate} onChange={(event) => setValidationDate(event.target.value)} className={field} />
              </label>
              <label className="space-y-1.5 text-sm font-medium">Observación
                <input value={validationNotes} onChange={(event) => setValidationNotes(event.target.value)} placeholder="Fortaleza o refuerzo recomendado..." className={field} />
              </label>
              {validationResult === 'validated' ? (
                <>
                  <label className="space-y-1.5 text-sm font-medium sm:col-span-2">Destino después de validar
                    <select value={destination} onChange={(event) => setDestination(event.target.value as NextDestination | '')} className={field}>
                      <option value="">Sin definir</option>
                      {(Object.keys(DESTINATION_LABELS) as NextDestination[]).map((key) => <option key={key} value={key}>{DESTINATION_LABELS[key]}</option>)}
                    </select>
                  </label>
                  {currentAttempt && (
                    <label className="flex cursor-pointer items-center gap-3 text-sm font-medium sm:col-span-2">
                      <input type="checkbox" checked={leaveCurrent} onChange={(event) => setLeaveCurrent(event.target.checked)} className="size-4 accent-primary" />
                      Retirarla del curso actual de este módulo (ya no saldrá en el cuaderno de notas)
                    </label>
                  )}
                </>
              ) : (
                <p className="text-sm text-muted-foreground sm:col-span-2">Sigue en el proceso completo del módulo.</p>
              )}
            </div>
          )}
          <div className="flex justify-end sm:col-span-2">
            <Button type="submit" disabled={registerCompletion.isPending || withdraw.isPending || !route}>Registrar formación previa</Button>
          </div>
        </form>
      </div>

      {all.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Antecedentes registrados</h2>
            <button type="button" aria-pressed={onlyPending} onClick={() => setOnlyPending((value) => !value)}
              className={cn('inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                onlyPending ? 'border-primary bg-primary text-primary-foreground' : 'bg-card text-muted-foreground hover:text-foreground')}>
              Certificado pendiente ({pendingCertificates})
            </button>
          </div>
          {visible.length === 0 && <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">No hay certificados pendientes.</p>}
          <div className="grid gap-3 md:grid-cols-2">
            {visible.map((completion) => <CompletionCard key={completion.id} completion={completion} />)}
          </div>
        </div>
      )}
    </>
  )
}
