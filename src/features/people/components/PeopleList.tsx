import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CircleAlert, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { usePeople } from '../hooks/usePeople'
import { getMissingPersonData } from '../missingData'
import type { Person, PersonType } from '../types'
import { PERSON_TYPE_LABELS } from '../types'

type FilterType = PersonType | 'all'
type ParticipationFilter = 'all' | 'active' | 'inactive' | 'unset'

const TYPE_FILTERS: { value: FilterType; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'member', label: 'Miembros' },
  { value: 'believer', label: 'Creyentes' },
  { value: 'visitor', label: 'Visitantes' },
]

const PARTICIPATION_OPTIONS: { value: ParticipationFilter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'active', label: 'Activas' },
  { value: 'inactive', label: 'Inactivas' },
  { value: 'unset', label: 'Sin definir' },
]

function normalizeSearchText(value: string) {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('es').trim()
}

function matchesParticipation(person: Person, filter: ParticipationFilter) {
  if (filter === 'all') return true
  return filter === 'unset' ? person.participation_status === null : person.participation_status === filter
}

export function PeopleList() {
  const { data: people, isLoading, error } = usePeople()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterType>('all')
  const [participation, setParticipation] = useState<ParticipationFilter>('all')
  const [onlyIncomplete, setOnlyIncomplete] = useState(false)

  if (error) return <p role="alert" className="text-sm text-destructive">Error al cargar personas: {error.message}</p>

  const active = (people ?? []).filter((person: Person) => person.is_active)
  const needle = normalizeSearchText(search)
  const byParticipation = active.filter((person: Person) => matchesParticipation(person, participation))
  const filtered = byParticipation.filter((person: Person) =>
    (filter === 'all' || person.person_type === filter) &&
    (!onlyIncomplete || getMissingPersonData(person).length > 0) &&
    normalizeSearchText(`${person.first_name} ${person.last_name}`).includes(needle)
  )
  const incompleteCount = active.filter((person: Person) => getMissingPersonData(person).length > 0).length
  const countFor = (value: FilterType) => byParticipation.filter((person: Person) => value === 'all' || person.person_type === value).length

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          type="search"
          value={search}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) => setSearch(event.target.value)}
          placeholder="Buscar por nombre…"
          aria-label="Buscar persona por nombre"
          autoComplete="off"
          spellCheck={false}
          className="h-12 pl-10"
        />
      </div>

      <div role="group" aria-label="Tipo de persona" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        {TYPE_FILTERS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
            className={cn(
              'inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              filter === value ? 'bg-primary font-semibold text-primary-foreground' : 'bg-secondary text-secondary-foreground hover:bg-accent'
            )}
          >
            {label} ({countFor(value)})
          </button>
        ))}
        <button
          type="button"
          aria-pressed={onlyIncomplete}
          onClick={() => setOnlyIncomplete((value) => !value)}
          className={cn(
            'inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            onlyIncomplete ? 'border-primary bg-primary font-semibold text-primary-foreground' : 'border-gold/60 text-foreground hover:bg-gold/10'
          )}
        >
          <CircleAlert className="size-4" aria-hidden="true" />
          Datos incompletos ({incompleteCount})
        </button>
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{filtered.length} de {active.length} personas</p>
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Participación:</span>
          <select
            value={participation}
            onChange={(event) => setParticipation(event.target.value as ParticipationFilter)}
            className="h-11 rounded-lg border border-input bg-background px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {PARTICIPATION_OPTIONS.map(({ value, label }) => (
              <option key={value} value={value}>{label} ({active.filter((person: Person) => matchesParticipation(person, value)).length})</option>
            ))}
          </select>
        </label>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-[72px] animate-pulse rounded-xl bg-muted" />)}</div>
      ) : filtered.length === 0 ? (
        <p className="py-12 text-center text-muted-foreground">
          {search || filter !== 'all' || participation !== 'all' || onlyIncomplete ? 'No hay personas que coincidan con el filtro.' : 'No hay personas registradas aún.'}
        </p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
          {filtered.map((person: Person) => {
            const missing = getMissingPersonData(person)
            return (
            <li key={person.id}>
              <Link
                to={`/people/${person.id}`}
                className={cn(
                  'flex min-h-[72px] items-center gap-3 px-4 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                  person.participation_status === 'active' && 'bg-accent/60 hover:bg-accent',
                  person.participation_status === 'inactive' && 'bg-gold/15 hover:bg-gold/30',
                  person.participation_status === null && 'hover:bg-accent/50'
                )}
              >
                <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent font-bold text-accent-foreground">
                  {person.avatar_url ? (
                    <img src={person.avatar_url} alt="" width={44} height={44} className="size-full object-cover" />
                  ) : (
                    <span aria-hidden="true">{person.first_name[0]}{person.last_name[0]}</span>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-semibold">{person.last_name}, {person.first_name}</span>
                  <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                    {PERSON_TYPE_LABELS[person.person_type as PersonType]} · {person.phone ?? person.email ?? 'Sin contacto registrado'}
                    <span className="sr-only"> · Participación: {person.participation_status === 'active' ? 'activa' : person.participation_status === 'inactive' ? 'inactiva' : 'sin definir'}</span>
                  </span>
                </span>
                {missing.length > 0 && (
                  <span className="flex shrink-0 items-center text-warning-foreground" title={`Faltan: ${missing.join(', ')}`}>
                    <CircleAlert className="size-5" aria-hidden="true" />
                    <span className="sr-only">Faltan: {missing.join(', ')}</span>
                  </span>
                )}
              </Link>
            </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
