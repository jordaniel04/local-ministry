import { useState } from 'react'
import { CalendarDays, Clock, MoreVertical } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useConfirm } from '@/components/useConfirm'
import { cn } from '@/lib/utils'
import { useDeleteLeaderSession } from '../hooks/useLeaderSessions'
import { formatSessionDate, todayKey } from '../dates'
import type { LeaderSessionWithPerson } from '../types'

type Props = {
  session: LeaderSessionWithPerson
  onEdit: (session: LeaderSessionWithPerson) => void
}

export function SessionCard({ session, onEdit }: Props) {
  const deleteSession = useDeleteLeaderSession()
  const confirm = useConfirm()
  const [expanded, setExpanded] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const leaderName = session.leader ? `${session.leader.last_name}, ${session.leader.first_name}` : '—'
  const hasDetail = Boolean(session.summary || session.agreements)
  const nextPassed = Boolean(session.next_session_date && session.next_session_date < todayKey())

  async function handleDelete() {
    setMenuOpen(false)
    if (!(await confirm({ title: `¿Eliminar esta sesión con ${leaderName}?` }))) return
    await deleteSession.mutateAsync(session.id)
  }

  return (
    <li className="list-none overflow-hidden rounded-2xl border bg-card">
      <div className="flex items-start gap-2 p-4">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-semibold">
            <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            {formatSessionDate(session.session_date)}
          </p>
          {session.next_session_date && (
            <span className={cn(
              'mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
              nextPassed ? 'bg-gold/15 text-warning-foreground' : 'bg-accent text-accent-foreground',
            )}>
              <Clock className="size-3" strokeWidth={3} aria-hidden="true" />
              Próxima: {formatSessionDate(session.next_session_date)}{nextPassed ? ' · ya pasó' : ''}
            </span>
          )}
          {session.summary && !expanded && <p className="mt-2 line-clamp-1 text-sm text-secondary-foreground">{session.summary}</p>}
        </div>

        <div className="relative -mr-2 -mt-2 shrink-0">
          <Button variant="ghost" size="icon" aria-label="Más acciones de la sesión" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
            <MoreVertical />
          </Button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} aria-hidden="true" />
              <div className="absolute right-0 top-full z-20 mt-1 w-40 rounded-lg border bg-popover p-1 shadow-md">
                <button type="button" onClick={() => { setMenuOpen(false); onEdit(session) }} className="flex min-h-11 w-full items-center rounded-md px-3 text-left text-sm hover:bg-muted">Editar</button>
                <button type="button" onClick={() => void handleDelete()} disabled={deleteSession.isPending} className="flex min-h-11 w-full items-center rounded-md px-3 text-left text-sm text-destructive hover:bg-destructive/10">Eliminar</button>
              </div>
            </>
          )}
        </div>
      </div>

      {expanded && (
        <div className="space-y-3 border-t bg-secondary p-4">
          {session.summary && (
            <div>
              <h4 className="text-sm font-semibold text-secondary-foreground">Resumen</h4>
              <p className="mt-0.5 whitespace-pre-wrap text-sm">{session.summary}</p>
            </div>
          )}
          {session.agreements && (
            <div>
              <h4 className="text-sm font-semibold text-secondary-foreground">Acuerdos</h4>
              <p className="mt-0.5 whitespace-pre-wrap text-sm">{session.agreements}</p>
            </div>
          )}
        </div>
      )}

      {hasDetail && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
          className="flex min-h-11 w-full items-center border-t px-4 text-sm font-semibold text-primary hover:bg-muted/40"
        >
          {expanded ? 'Ocultar detalle' : 'Ver detalle'}
        </button>
      )}
    </li>
  )
}
