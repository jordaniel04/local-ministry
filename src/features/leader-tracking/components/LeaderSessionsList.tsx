import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, ChevronLeft, ChevronRight, Clock, Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useMinistries } from '@/features/ministries/hooks/useMinistries'
import { cn } from '@/lib/utils'
import { useLeaderSessions } from '../hooks/useLeaderSessions'
import { OVERDUE_AFTER_DAYS, daysSince, formatSessionDate, todayKey } from '../dates'
import { SessionCard } from './SessionCard'
import { SessionForm } from './SessionForm'
import type { LeaderSessionWithPerson } from '../types'

type LeaderSummary = {
  id: string
  name: string
  initials: string
  sessions: LeaderSessionWithPerson[]
  lastDate: string | null
  nextDate: string | null
  needsSession: boolean
  daysWithout: number | null
}

type Filter = 'all' | 'needs' | 'ok'

function normalize(value: string) {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('es').trim()
}

function StatusChip({ leader }: { leader: LeaderSummary }) {
  if (!leader.needsSession) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">
        <Check className="size-3" strokeWidth={3} aria-hidden="true" />
        Al día{leader.nextDate ? ` · próxima ${formatSessionDate(leader.nextDate)}` : ''}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-2.5 py-1 text-xs font-semibold text-warning-foreground">
      <Clock className="size-3" strokeWidth={3} aria-hidden="true" />
      {leader.daysWithout === null ? 'Sin sesiones registradas' : `Sin sesión hace ${leader.daysWithout} días`}
    </span>
  )
}

export function LeaderSessionsList() {
  const [searchParams] = useSearchParams()
  const personId = searchParams.get('person')
  const { data: sessions, isLoading, error } = useLeaderSessions()
  const { data: ministries } = useMinistries()
  const [selectedId, setSelectedId] = useState<string | null>(personId)
  const [filter, setFilter] = useState<Filter>('all')
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<LeaderSessionWithPerson | undefined>()

  const leaders = useMemo<LeaderSummary[]>(() => {
    const byId = new Map<string, { name: string; initials: string }>()
    for (const ministry of ministries ?? []) {
      for (const leader of ministry.leaders) {
        byId.set(leader.person_id, {
          name: `${leader.last_name}, ${leader.first_name}`,
          initials: `${leader.first_name[0] ?? ''}${leader.last_name[0] ?? ''}`,
        })
      }
    }
    for (const session of sessions ?? []) {
      if (session.leader && !byId.has(session.leader_id)) {
        byId.set(session.leader_id, {
          name: `${session.leader.last_name}, ${session.leader.first_name}`,
          initials: `${session.leader.first_name[0] ?? ''}${session.leader.last_name[0] ?? ''}`,
        })
      }
    }
    const today = todayKey()
    return Array.from(byId, ([id, info]) => {
      const own = (sessions ?? []).filter((session) => session.leader_id === id)
      const lastDate = own.reduce<string | null>((latest, session) => (!latest || session.session_date > latest ? session.session_date : latest), null)
      const nextDate = own
        .map((session) => session.next_session_date)
        .filter((date): date is string => Boolean(date) && (date as string) >= today)
        .sort()[0] ?? null
      const daysWithout = lastDate ? daysSince(lastDate) : null
      return {
        id,
        ...info,
        sessions: own,
        lastDate,
        nextDate,
        daysWithout,
        needsSession: daysWithout === null || daysWithout > OVERDUE_AFTER_DAYS,
      }
    }).sort((a, b) => Number(b.needsSession) - Number(a.needsSession) || a.name.localeCompare(b.name, 'es'))
  }, [ministries, sessions])

  if (error) return <p role="alert" className="text-sm text-destructive">Error al cargar sesiones.</p>

  const needsCount = leaders.filter((leader) => leader.needsSession).length
  const visible = leaders.filter((leader) =>
    (filter === 'all' || (filter === 'needs') === leader.needsSession) && normalize(leader.name).includes(normalize(search)))
  const selected = leaders.find((leader) => leader.id === selectedId)

  function openEdit(session: LeaderSessionWithPerson) {
    setEditing(session)
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditing(undefined)
  }

  const filters: { value: Filter; label: string; count: number }[] = [
    { value: 'all', label: 'Todos', count: leaders.length },
    { value: 'needs', label: 'Requieren sesión', count: needsCount },
    { value: 'ok', label: 'Al día', count: leaders.length - needsCount },
  ]

  const list = (
    <div className={cn('space-y-4', selected && 'hidden md:block')}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          value={search}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) => setSearch(event.target.value)}
          placeholder="Buscar líder…"
          aria-label="Buscar líder"
          autoComplete="off"
          className="h-12 pl-10 md:h-11"
        />
      </div>
      <div role="group" aria-label="Filtro" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={filter === item.value}
            onClick={() => setFilter(item.value)}
            className={cn(
              'inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-full px-4 text-sm',
              filter === item.value ? 'bg-primary font-semibold text-primary-foreground' : 'bg-secondary text-secondary-foreground',
            )}
          >
            {item.label} ({item.count})
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="h-60 animate-pulse rounded-2xl bg-muted" />
      ) : visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          {leaders.length === 0 ? 'Aún no hay líderes asignados a ministerios.' : 'Ningún líder coincide.'}
        </p>
      ) : (
        <ul className="overflow-hidden rounded-2xl border">
          {visible.map((leader) => (
            <li key={leader.id} className="border-b last:border-b-0">
              <button
                type="button"
                aria-current={leader.id === selectedId}
                onClick={() => setSelectedId(leader.id)}
                className={cn(
                  'flex min-h-[4.75rem] w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-muted/40',
                  leader.needsSession && 'bg-gold/10',
                  leader.id === selectedId && 'md:bg-accent md:shadow-[inset_3px_0_0_var(--gold)]',
                )}
              >
                <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground">{leader.initials}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{leader.name}</span>
                  {leader.lastDate && <span className="block text-sm text-muted-foreground">Última sesión: {formatSessionDate(leader.lastDate)}</span>}
                  <span className="mt-1.5 block"><StatusChip leader={leader} /></span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )

  const detail = selected ? (
    <section aria-label={`Historial de ${selected.name}`} className="space-y-4">
      <button type="button" onClick={() => setSelectedId(null)} className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 font-semibold text-primary hover:bg-secondary md:hidden">
        <ChevronLeft className="size-5" aria-hidden="true" /> Líderes
      </button>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-bold">{selected.name}</h2>
          <div className="mt-1.5"><StatusChip leader={selected} /></div>
        </div>
        <Button onClick={() => setFormOpen(true)} className="h-12 shrink-0 md:h-11">
          <Plus className="size-4" aria-hidden="true" /> Nueva sesión
        </Button>
      </div>
      {selected.sessions.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">Todavía no hay sesiones 1:1 con este líder.</p>
      ) : (
        <ul className="space-y-3">
          {selected.sessions.map((session) => <SessionCard key={session.id} session={session} onEdit={openEdit} />)}
        </ul>
      )}
    </section>
  ) : (
    <p className="hidden rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground md:block">
      Elige un líder para ver su historial y registrar una sesión.
    </p>
  )

  return (
    <>
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">{leaders.length} líderes · {needsCount} requieren sesión</p>
        <div className="grid items-start gap-6 md:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
          {list}
          {detail}
        </div>
      </div>
      <SessionForm open={formOpen} onClose={closeForm} session={editing} defaultLeaderId={selectedId ?? undefined} />
    </>
  )
}
