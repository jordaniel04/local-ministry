import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { usePermissions } from '@/features/auth/permissions'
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
  participants: Map<string, string>
}

const number = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 })
const emptyPeriod: AttendancePeriod = { starts_on: '', ends_on: '', sessions: {} }

export function ModuleAttendanceGrade({ cycleId, moduleId, participants }: Props) {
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
  const result = preview.data ?? (!draft ? saved.data?.result : undefined)
  const error = preview.error ?? save.error

  function update(next: AttendancePeriod) {
    setDraft({ period: next, revision })
    preview.reset()
    save.reset()
  }

  function setSession(id: string, reason: string) {
    const next = { ...period.sessions }
    if (reason === 'teaching' || reason === 'required') next[id] = reason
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
                  <p className="text-sm text-muted-foreground">Selecciona los cultos con enseñanza del manual y marca como obligatorios los que deban contar sin esa enseñanza.</p>
                  {sessions.data.length === 0 && <p className="text-sm">No hay cultos registrados en este período.</p>}
                  {Object.keys(selected).length < Object.keys(period.sessions).length && (
                    <p role="status" className="text-sm">Hay cultos de la selección anterior que ya no aparecen en este período.</p>
                  )}
                  <ul className="max-h-72 divide-y overflow-y-auto">
                    {sessions.data.map((session) => (
                      <li key={session.id}>
                        <label className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                          <span>{session.session_date} · {session.title}</span>
                          <select className="min-h-10 rounded-md border bg-background px-2" value={period.sessions[session.id] ?? ''}
                            onChange={(event) => setSession(session.id, event.target.value)}>
                            <option value="">Fuera del cálculo</option>
                            <option value="teaching">Con enseñanza del manual</option>
                            <option value="required">Obligatorio</option>
                          </select>
                        </label>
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
          {result && (
            <div className="space-y-2 overflow-x-auto">
              <h3 className="text-sm font-medium">{preview.data ? 'Resultado de la vista previa' : 'Asistencia guardada'}</h3>
              <p className="text-sm text-muted-foreground">{result.session_count} {result.session_count === 1 ? 'culto' : 'cultos'} · Escala de {number.format(result.scale)} · Peso de {number.format(result.weight)}%</p>
              {result.rows.length === 0 ? <p className="text-sm">No hay matrículas en curso para calcular.</p> : (
                <table aria-label="Notas de asistencia por participante" className="w-full min-w-80 text-left text-sm">
                  <thead className="border-b">
                    <tr><th scope="col" className="py-2 pr-3">Participante</th><th scope="col" className="pr-3">Nota</th><th scope="col">Aporte</th></tr>
                  </thead>
                  <tbody className="divide-y">
                    {result.rows.filter((row) => participants.has(row.enrollment_id)).map((row) => (
                      <tr key={row.enrollment_id}>
                        <th scope="row" className="py-2 pr-3 font-medium">{participants.get(row.enrollment_id)}</th>
                        <td className="pr-3">{row.grade === null ? `Pendiente · ${row.missing} ${row.missing === 1 ? 'marca faltante' : 'marcas faltantes'}` : number.format(row.grade)}</td>
                        <td>{row.contribution === null ? '—' : number.format(row.contribution)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </>
      )}
    </section>
  )
}
