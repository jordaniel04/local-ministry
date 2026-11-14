import { useState } from 'react'
import { ChevronRight, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useClassSessions, useDeleteSession } from '../hooks/useAttendance'
import type { ClassSession } from '../types'
import { AttendanceSheet } from './AttendanceSheet'
import { LastSessionCard } from './LastSessionCard'
import { SessionForm } from './SessionForm'

function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

export function SessionList() {
  const { data: sessions, isLoading } = useClassSessions()
  const deleteSession = useDeleteSession()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)

  const all = sessions ?? []
  const selected: ClassSession | null = all.find((session) => session.id === selectedId) ?? null
  const [latest, ...previous] = all

  const newSessionButton = (
    <Button variant="outline" className="h-12 w-full gap-2 border-primary text-primary md:h-11 md:w-auto" onClick={() => setShowForm(true)}>
      <Plus aria-hidden="true" />Nueva sesión
    </Button>
  )

  const loadingBlock = (
    <div className="space-y-2">{[...Array(4)].map((_, i) => <div key={i} className="h-14 animate-pulse rounded-lg bg-muted" />)}</div>
  )

  const emptyBlock = (
    <p className="py-8 text-center text-sm text-muted-foreground">No hay sesiones registradas. Crea la primera sesión para empezar a tomar asistencia.</p>
  )

  const sheet = selected && (
    <AttendanceSheet
      key={selected.id}
      session={selected}
      onBack={() => setSelectedId(null)}
      onDelete={() => deleteSession.mutate(selected.id, { onSuccess: () => setSelectedId(null) })}
    />
  )

  return (
    <>
      <SessionForm open={showForm} onClose={() => setShowForm(false)} />

      {/* Celular: o la lista, o la hoja de la sesión elegida */}
      <div className="space-y-5 md:hidden">
        {selected ? sheet : (
          <>
            {isLoading ? loadingBlock : all.length === 0 ? emptyBlock : <LastSessionCard session={latest} onOpen={() => setSelectedId(latest.id)} />}
            {newSessionButton}
            {previous.length > 0 && (
              <section aria-label="Sesiones anteriores" className="space-y-2">
                <h2 className="font-semibold">Anteriores</h2>
                <ul className="divide-y overflow-hidden rounded-xl border bg-card">
                  {previous.map((session) => (
                    <li key={session.id}>
                      <button type="button" onClick={() => setSelectedId(session.id)} className="flex min-h-15 w-full items-center gap-3 px-4 py-2 text-left hover:bg-muted/50">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{session.title}</span>
                          <span className="block text-sm capitalize text-muted-foreground">{formatDate(session.session_date)}</span>
                        </span>
                        <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>

      {/* Escritorio: sesiones a la izquierda, hoja a la derecha */}
      <div className="hidden gap-8 md:grid md:grid-cols-[320px_minmax(0,1fr)] md:items-start">
        <section aria-label="Sesiones" className="space-y-3">
          {newSessionButton}
          {isLoading ? loadingBlock : all.length === 0 ? emptyBlock : (
            <ul className="divide-y overflow-hidden rounded-xl border bg-card">
              {all.map((session) => (
                <li key={session.id}>
                  <button
                    type="button"
                    aria-current={session.id === selectedId ? 'true' : undefined}
                    onClick={() => setSelectedId(session.id)}
                    className={cn('block min-h-14 w-full border-l-[3px] px-4 py-3 text-left transition-colors hover:bg-muted/50', session.id === selectedId ? 'border-primary bg-accent' : 'border-transparent')}
                  >
                    <span className="block truncate font-semibold">{session.title}</span>
                    <span className="block text-sm capitalize text-muted-foreground">{formatDate(session.session_date)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <div>
          {sheet ?? <p className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">Elige una sesión para tomar asistencia.</p>}
        </div>
      </div>
    </>
  )
}
