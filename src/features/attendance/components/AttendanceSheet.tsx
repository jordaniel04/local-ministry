import { useState } from 'react'
import { ChevronLeft, MoreVertical, Search } from 'lucide-react'
import { useConfirm } from '@/components/useConfirm'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { useMarkManyAttendance, useSessionAttendance, useUpsertAttendance } from '../hooks/useAttendance'
import { useAttendanceRoster } from '../hooks/useAttendanceRoster'
import type { AttendanceStatus, ClassSession } from '../types'
import { AttendanceStatusButtons } from './AttendanceStatusButtons'

type Props = {
  session: ClassSession
  onBack: () => void
  onDelete: () => void
}

function formatSessionDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('es', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
}

export function AttendanceSheet({ session, onBack, onDelete }: Props) {
  const confirm = useConfirm()
  const [search, setSearch] = useState('')
  const [onlyPending, setOnlyPending] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const roster = useAttendanceRoster()
  const records = useSessionAttendance(session.id)
  const upsert = useUpsertAttendance(session.id)
  const markMany = useMarkManyAttendance(session.id)

  const statusByPerson = new Map((records.data ?? []).map((record) => [record.person_id, record.status as AttendanceStatus]))
  const pending = roster.people.filter((person) => !statusByPerson.has(person.id))
  const marked = roster.people.length - pending.length
  const progress = roster.people.length ? Math.round((marked / roster.people.length) * 100) : 0

  const visible = roster.people.filter((person) => {
    const matches = `${person.first_name} ${person.last_name}`.toLowerCase().includes(search.toLowerCase())
    return matches && (!onlyPending || !statusByPerson.has(person.id))
  })

  async function markPendingPresent() {
    const accepted = await confirm({
      title: `¿Marcar ${pending.length} pendientes como presentes?`,
      description: 'Solo se marcan quienes aún no tienen estado. Después puedes cambiar a cada persona.',
      confirmLabel: 'Marcar presentes',
      destructive: false,
    })
    if (accepted) markMany.mutate({ personIds: pending.map((person) => person.id), status: 'present' })
  }

  async function requestDelete() {
    setMenuOpen(false)
    const accepted = await confirm({
      title: `¿Eliminar "${session.title}"?`,
      description: 'Se borrará también su asistencia.',
    })
    if (accepted) onDelete()
  }

  const loading = roster.isLoading || records.isLoading
  const saveError = upsert.isError || markMany.isError

  return (
    <section aria-label="Tomar asistencia" className="overflow-hidden rounded-xl border bg-card">
      <header className="space-y-3 border-b p-4 md:p-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Button variant="ghost" size="icon" className="-ml-2 md:hidden" onClick={onBack} aria-label="Volver a las sesiones">
            <ChevronLeft />
          </Button>
          <div className="min-w-0 flex-1 basis-60">
            <h2 className="text-lg font-bold md:text-xl">{session.title}</h2>
            <p className="text-sm capitalize text-muted-foreground">{formatSessionDate(session.session_date)}</p>
          </div>
          <Button
            variant="outline"
            className="hidden border-primary text-primary md:inline-flex"
            disabled={pending.length === 0 || markMany.isPending}
            onClick={() => void markPendingPresent()}
          >
            Marcar {pending.length} pendientes como presentes
          </Button>
          <div className="relative">
            <Button variant="ghost" size="icon" aria-label="Más acciones de la sesión" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
              <MoreVertical />
            </Button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} aria-hidden="true" />
                <div className="absolute right-0 top-full z-20 mt-1 w-48 rounded-lg border bg-popover p-1 shadow-md">
                  <button type="button" onClick={() => void requestDelete()} className="flex min-h-11 w-full items-center rounded-md px-3 text-left text-sm text-destructive hover:bg-destructive/10">
                    Eliminar sesión
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex justify-between text-sm">
            <b>{marked} de {roster.people.length} marcados</b>
            <span className="text-muted-foreground">{pending.length} pendientes</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Personas marcadas">
            <div className="h-full bg-primary transition-[width]" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar persona…"
              aria-label="Buscar persona en la asistencia"
              autoComplete="off"
              className="h-12 pl-9 md:h-11"
            />
          </div>
          <div role="group" aria-label="Filtrar personas" className="flex rounded-xl bg-muted p-1">
            <button type="button" aria-pressed={!onlyPending} onClick={() => setOnlyPending(false)} className={cn('min-h-10 flex-1 rounded-lg px-4 text-sm md:min-h-9', !onlyPending ? 'bg-background font-semibold shadow-sm' : 'text-muted-foreground')}>
              Todas ({roster.people.length})
            </button>
            <button type="button" aria-pressed={onlyPending} onClick={() => setOnlyPending(true)} className={cn('min-h-10 flex-1 rounded-lg px-4 text-sm md:min-h-9', onlyPending ? 'bg-background font-semibold shadow-sm' : 'text-muted-foreground')}>
              Pendientes ({pending.length})
            </button>
          </div>
        </div>
      </header>

      {saveError && (
        <div role="alert" className="m-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          No se pudo guardar la asistencia. Comprueba la conexión e inténtalo de nuevo.
        </div>
      )}

      {loading ? (
        <div className="space-y-2 p-4">{[...Array(4)].map((_, i) => <div key={i} className="h-20 animate-pulse rounded-lg bg-muted" />)}</div>
      ) : roster.people.length === 0 ? (
        <p className="p-8 text-center text-sm text-muted-foreground">No hay personas con matrícula activa en el ciclo en curso.</p>
      ) : visible.length === 0 ? (
        <p className="p-8 text-center text-sm text-muted-foreground">{onlyPending && !search ? 'Todas las personas ya están marcadas.' : 'No hay personas que coincidan con la búsqueda.'}</p>
      ) : (
        <ul className="divide-y">
          {visible.map((person) => {
            const status = statusByPerson.get(person.id) ?? null
            const name = `${person.last_name}, ${person.first_name}`
            return (
              <li key={person.id} className={cn('@container flex flex-col gap-2.5 px-4 py-3.5 md:px-5 md:py-3', !status && 'bg-gold/10')}>
                <div className="flex flex-col gap-2.5 @4xl:flex-row @4xl:items-center @4xl:gap-4">
                <p className="flex min-w-0 flex-1 items-center gap-2 text-[17px] font-semibold md:text-[15px]">
                  {!status && <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-gold" />}
                  <span className="break-words">{name}</span>
                  {!status && <span className="ml-auto shrink-0 text-xs font-medium text-warning-foreground">Sin marcar</span>}
                </p>
                <AttendanceStatusButtons personName={name} value={status} disabled={upsert.isPending} onChange={(next) => upsert.mutate({ personId: person.id, status: next })} />
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <div className="sticky bottom-16 border-t bg-card p-3 md:hidden">
        <Button variant="outline" className="h-13 w-full border-primary text-base text-primary" disabled={pending.length === 0 || markMany.isPending} onClick={() => void markPendingPresent()}>
          Marcar {pending.length} pendientes como presentes
        </Button>
      </div>
    </section>
  )
}
