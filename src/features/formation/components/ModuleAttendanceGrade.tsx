import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { usePermissions } from '@/features/auth/permissions'
import { cn } from '@/lib/utils'
import {
  type AttendancePeriod,
  useAttendanceGradeSessions,
  useModuleAttendanceGrade,
  usePreviewAttendanceGrade,
  useSaveAttendanceGrade,
} from '../hooks/useModuleAttendanceGrade'

type Props = {
  cycleId: string
  moduleId: string
}

const emptyPeriod: AttendancePeriod = { starts_on: '', ends_on: '', sessions: {} }

export function ModuleAttendanceGrade({ cycleId, moduleId }: Props) {
  const { canWrite } = usePermissions()
  const editable = canWrite('formation')
  const saved = useModuleAttendanceGrade(cycleId, moduleId)
  const preview = usePreviewAttendanceGrade(cycleId, moduleId)
  const save = useSaveAttendanceGrade(cycleId, moduleId)
  const [draft, setDraft] = useState<{ period: AttendancePeriod; revision?: string } | null>(null)
  const period = draft?.period ?? saved.data ?? emptyPeriod
  const revision = draft ? draft.revision : saved.data?.revision
  const validRange = Boolean(period.starts_on && period.ends_on && period.starts_on <= period.ends_on)
  const sessions = useAttendanceGradeSessions(period.starts_on, period.ends_on)
  const selected = Object.fromEntries(
    Object.entries(period.sessions).filter(([id]) => sessions.data?.some((session) => session.id === id)),
  )
  const available = validRange && sessions.isSuccess && !sessions.isFetching && Object.keys(selected).length > 0
  const busy = preview.isPending || save.isPending
  const error = preview.error ?? save.error

  function update(next: AttendancePeriod) {
    setDraft({ period: next, revision })
    preview.reset()
    save.reset()
  }

  function setSession(id: string, counts: boolean) {
    const next = { ...period.sessions }
    if (counts) next[id] = 'required'
    else delete next[id]
    update({ ...period, sessions: next })
  }

  function selectedPeriod(): AttendancePeriod {
    return { starts_on: period.starts_on, ends_on: period.ends_on, sessions: selected }
  }

  async function persist() {
    if (!preview.data || !available) return
    await save.mutateAsync({ period: selectedPeriod(), preview: preview.data, revision })
    setDraft(null)
    preview.reset()
  }

  return (
    <section aria-labelledby="module-attendance-title" className="space-y-4 rounded-2xl border bg-card p-4 md:p-5">
      <h2 id="module-attendance-title" className="font-semibold">Nota de asistencia</h2>
      {saved.isPending && <p role="status" className="text-sm">Cargando el período de asistencia…</p>}
      {saved.isError && <p role="alert" className="text-sm">No se pudo cargar el período de asistencia.</p>}
      {saved.isSuccess && (
        <>
          {editable ? (
            <fieldset disabled={busy} className="space-y-4">
              <legend className="sr-only">Período y cultos del manual</legend>
              <div className="grid max-w-lg gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-sm">Desde
                  <Input type="date" value={period.starts_on} onChange={(event) => update({ ...period, starts_on: event.target.value })} />
                </label>
                <label className="space-y-1 text-sm">Hasta
                  <Input type="date" min={period.starts_on || undefined} value={period.ends_on} onChange={(event) => update({ ...period, ends_on: event.target.value })} />
                </label>
              </div>
              {period.starts_on && period.ends_on && !validRange && <p role="alert" className="text-sm">La fecha final debe ser igual o posterior a la inicial.</p>}
              {validRange && sessions.isPending && <p role="status" className="text-sm">Buscando cultos…</p>}
              {validRange && sessions.isError && <p role="alert" className="text-sm">No se pudieron cargar los cultos del período.</p>}
              {validRange && sessions.isSuccess && (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Marca como «Obligatorio para nota» los cultos que cuentan. Los demás quedan fuera del cálculo.</p>
                  {sessions.data.length === 0 && <p className="text-sm">No hay cultos registrados en este período.</p>}
                  {Object.keys(selected).length < Object.keys(period.sessions).length && (
                    <p role="status" className="text-sm">Hay cultos de la selección anterior que ya no aparecen en este período.</p>
                  )}
                  <ul className="max-h-72 divide-y overflow-y-auto">
                    {sessions.data.map((session) => (
                      <li key={session.id}>
                        <div className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                          <span id={`culto-${session.id}`}>{session.session_date} · {session.title}</span>
                          <div role="radiogroup" aria-labelledby={`culto-${session.id}`} className="inline-flex rounded-lg border p-0.5">
                            {[{ counts: false, label: 'Fuera del cálculo' }, { counts: true, label: 'Obligatorio para nota' }].map((option) => {
                              const active = Boolean(period.sessions[session.id]) === option.counts
                              return (
                                <button key={option.label} type="button" role="radio" aria-checked={active} onClick={() => setSession(session.id, option.counts)}
                                  className={cn('min-h-10 rounded-md px-3 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                    active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
                                  {option.label}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" disabled={!available} onClick={() => { save.reset(); preview.mutate(selectedPeriod()) }}>
                  {preview.isPending ? 'Calculando…' : 'Vista previa'}
                </Button>
                <Button type="button" disabled={!available || !preview.data} onClick={() => void persist().catch(() => {})}>
                  {save.isPending ? 'Guardando…' : 'Guardar asistencia'}
                </Button>
                {(draft || save.isError) && <Button type="button" variant="ghost" onClick={() => {
                  setDraft(null)
                  preview.reset()
                  save.reset()
                  void saved.refetch()
                }}>Recargar período guardado</Button>}
              </div>
            </fieldset>
          ) : (
            <p className="text-sm text-muted-foreground">{saved.data ? `${period.starts_on} a ${period.ends_on}` : 'Todavía no hay un período de asistencia guardado.'}</p>
          )}
          {error && <p role="alert" className="text-sm text-destructive">{error.message}</p>}
          {save.isSuccess && <p role="status" className="text-sm">Se guardó la asistencia del módulo.</p>}
          {preview.data && !save.isSuccess && <p role="status" className="text-sm">Vista previa lista. Revisa los cultos y guarda la asistencia.</p>}
        </>
      )}
    </section>
  )
}
