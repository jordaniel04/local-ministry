import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronRight, Flag, Play, Search, Trophy } from 'lucide-react'
import { gsap } from 'gsap'
import { Input } from '@/components/ui/input'
import { usePeople } from '@/features/people/hooks/usePeople'
import { cn } from '@/lib/utils'
import { useAllPeopleProgress, useModules } from '../hooks/useFormation'
import { useLocalRoute } from '../hooks/useEnrollment'
import { useRouteModules } from '../hooks/useRoutes'
import type { Person } from '@/features/people/types'
import type { PersonProgressSummary } from '../types'

type Props = {
  onSelectPerson: (personId: string) => void
}

type MapPoint = { x: number; y: number }

const MAP_WIDTH = 1000
const X_POSITIONS = [220, 500, 820]
const NODE_COLORS = [
  'from-primary to-primary/80 ring-accent',
  'from-primary/90 to-primary/70 ring-accent',
]

function createRoutePoints(count: number, mapHeight: number): MapPoint[] {
  const rows = Math.ceil(count / X_POSITIONS.length)
  const rowGap = rows > 1 ? (mapHeight - 160) / (rows - 1) : 0
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / X_POSITIONS.length)
    const column = index % X_POSITIONS.length
    const rowXs = row % 2 === 0 ? X_POSITIONS : [...X_POSITIONS].reverse()
    return {
      x: rowXs[column],
      y: mapHeight - 80 - row * rowGap,
    }
  })
}

export function StudentsProgressOverview({ onSelectPerson }: Props) {
  const [search, setSearch] = useState('')
  const [view, setView] = useState<'list' | 'map'>('list')
  const [stage, setStage] = useState('all')
  const [animationRun, setAnimationRun] = useState(0)
  const boardRef = useRef<HTMLDivElement>(null)
  const { data: people, isLoading: peopleLoading } = usePeople()
  const { data: modules, isLoading: modulesLoading } = useModules()
  const { data: route, isLoading: routeLoading } = useLocalRoute()
  const { data: routeModules = [], isLoading: routeModulesLoading } = useRouteModules(route?.id ?? null)
  const activePeople = useMemo(
    () => (people ?? []).filter((person) => person.is_active),
    [people]
  )
  const personIds = useMemo(() => activePeople.map((person) => person.id), [activePeople])
  const routeStages = routeModules
    .map((entry) => modules?.find((module) => module.id === entry.module_id))
    .filter((module): module is NonNullable<typeof modules>[number] => Boolean(module?.is_active))
  const { data: summaries, isLoading: progressLoading } = useAllPeopleProgress(personIds, routeStages.map((module) => module.id))
  const summaryByPerson = useMemo(
    () => new Map((summaries ?? []).map((summary) => [summary.personId, summary])),
    [summaries]
  )
  const mapHeight = Math.max(680, Math.ceil((routeStages.length + 1) / X_POSITIONS.length) * 170)
  const startPoint: MapPoint = { x: 70, y: mapHeight - 50 }
  const routePoints = createRoutePoints(routeStages.length + 1, mapHeight)
  const modulePoints = routePoints.slice(0, routeStages.length)
  const goalPoint = routePoints[routeStages.length] ?? { x: 820, y: 80 }
  const pathPoints = [startPoint, ...modulePoints, goalPoint]
    .map((point) => `${point.x},${point.y}`)
    .join(' ')
  const normalizedSearch = search.trim().toLocaleLowerCase('es')
  const visiblePeople = useMemo(() => activePeople.filter((person) =>
    !normalizedSearch || `${person.first_name} ${person.last_name}`
      .toLocaleLowerCase('es')
      .includes(normalizedSearch)
  ), [activePeople, normalizedSearch])
  const isLoading = peopleLoading || modulesLoading || progressLoading || routeLoading || routeModulesLoading

  useLayoutEffect(() => {
    if (!boardRef.current || isLoading) return
    const context = gsap.context(() => {
      gsap.fromTo('[data-route-node]',
        { scale: 0.75, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.45, stagger: 0.09, ease: 'back.out(1.6)' }
      )
      gsap.fromTo('[data-student-avatar]',
        { y: 24, scale: 0.45, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.5, delay: 0.25, stagger: 0.07, ease: 'back.out(1.9)' }
      )
    }, boardRef)
    return () => context.revert()
  }, [animationRun, isLoading, view])

  if (!isLoading && routeStages.length === 0) {
    return <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
      {route ? 'La ruta en curso no tiene manuales activos.' : 'No hay una ruta en curso. Inicia un ciclo desde Administración.'}
    </p>
  }

  const stageCounts = useMemo(() => {
    const counts = new Map<string, number>()
    let completed = 0
    for (const person of visiblePeople) {
      const summary = summaryByPerson.get(person.id)
      if (summary?.completedRoute) completed += 1
      else if (summary?.currentModuleId) counts.set(summary.currentModuleId, (counts.get(summary.currentModuleId) ?? 0) + 1)
    }
    return { counts, completed }
  }, [visiblePeople, summaryByPerson])
  const listPeople = useMemo(() => visiblePeople.filter((person) => {
    const summary = summaryByPerson.get(person.id)
    if (stage === 'all') return true
    if (stage === 'done') return Boolean(summary?.completedRoute)
    return !summary?.completedRoute && summary?.currentModuleId === stage
  }), [visiblePeople, summaryByPerson, stage])

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Vista" className="flex w-full rounded-xl bg-muted p-1 md:inline-flex md:w-auto">
          {([['list', 'Lista'], ['map', 'Mapa']] as const).map(([value, label]) => (
            <button key={value} type="button" aria-pressed={view === value} onClick={() => setView(value)} className={cn('min-h-11 flex-1 rounded-lg px-5 text-sm md:min-h-9', view === value ? 'bg-background font-semibold shadow-sm' : 'text-muted-foreground')}>{label}</button>
          ))}
        </div>
        <div className="relative w-full md:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar persona…"
            aria-label="Buscar persona"
            autoComplete="off"
            className="h-12 pl-10 md:h-11"
          />
        </div>
        {view === 'map' && (
          <button
            type="button"
            onClick={() => setAnimationRun((run) => run + 1)}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 md:ml-auto"
          >
            <Play className="size-4 fill-current" aria-hidden="true" />
            Iniciar recorrido
          </button>
        )}
      </div>

      {view === 'list' && (
        <div role="group" aria-label="Etapa" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
          {[
            { id: 'all', label: 'Todas', count: visiblePeople.length },
            ...routeStages.map((module) => ({ id: module.id, label: module.name, count: stageCounts.counts.get(module.id) ?? 0 })),
            { id: 'done', label: 'Completada', count: stageCounts.completed },
          ].map((chip) => (
            <button
              key={chip.id}
              type="button"
              aria-pressed={stage === chip.id}
              onClick={() => setStage(chip.id)}
              className={cn('inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-full px-4 text-sm', stage === chip.id ? 'bg-primary font-semibold text-primary-foreground' : 'bg-secondary text-secondary-foreground')}
            >
              {chip.label} ({chip.count})
            </button>
          ))}
        </div>
      )}

      {view === 'list' ? (
        isLoading ? (
          <div className="h-72 animate-pulse rounded-2xl bg-muted" />
        ) : listPeople.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">No hay personas en esta etapa.</p>
        ) : (
          <div className="overflow-hidden rounded-2xl border">
            <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.2fr)_7.5rem] gap-4 border-b bg-secondary px-5 py-3 text-sm font-semibold text-secondary-foreground md:grid">
              <span>Persona</span><span>Manual actual</span><span>Avance</span><span className="text-right">Lecciones</span>
            </div>
            <ul>
              {listPeople.map((person) => {
                const summary = summaryByPerson.get(person.id)
                const done = Boolean(summary?.completedRoute)
                const percent = Math.round(summary?.progressPercentage ?? 0)
                const low = !done && percent < 10
                const stageName = done ? '—' : summary?.currentModuleName ?? '—'
                return (
                  <li key={person.id} className="border-b last:border-b-0">
                    <button
                      type="button"
                      onClick={() => onSelectPerson(person.id)}
                      className={cn('flex min-h-[4.75rem] w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-muted/40 md:grid md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.2fr)_7.5rem] md:gap-4 md:px-5', low && 'bg-gold/10')}
                    >
                      <span className="flex min-w-0 flex-1 items-center gap-3">
                        <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent text-sm font-bold text-accent-foreground md:size-9">
                          {person.avatar_url ? <img src={person.avatar_url} alt="" className="size-full object-cover" /> : <>{person.first_name[0] ?? ''}{person.last_name[0] ?? ''}</>}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold md:text-[15px]">{person.last_name}, {person.first_name}</span>
                          <span className="block truncate text-sm text-muted-foreground md:hidden">{done ? '' : stageName}</span>
                          <span className="mt-1 flex items-center gap-2 md:hidden">
                            {done ? <CompletedBadge /> : <ProgressBar percent={percent} />}
                          </span>
                        </span>
                      </span>
                      <span className="hidden truncate md:block">{stageName}</span>
                      <span className="hidden items-center gap-2.5 md:flex">{done ? <CompletedBadge /> : <ProgressBar percent={percent} />}</span>
                      <span className="hidden text-right text-sm text-muted-foreground md:block">{summary?.completedCount ?? 0} de {summary?.totalCount ?? 0}</span>
                      <ChevronRight className="size-5 shrink-0 text-muted-foreground md:hidden" aria-hidden="true" />
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      ) : isLoading ? (
        <div className="h-[520px] animate-pulse rounded-[2rem] bg-muted" />
      ) : (
        <div className="rounded-[2rem] border bg-secondary p-2 sm:p-4">
          <div className="overflow-x-auto overscroll-x-contain pb-2 [scrollbar-width:thin]">
            <div
              ref={boardRef}
              className="relative min-w-[760px] overflow-hidden rounded-[1.5rem] [background-image:radial-gradient(circle_at_center,color-mix(in_srgb,var(--primary)_14%,transparent)_1.5px,transparent_1.5px)] [background-size:28px_28px]"
              style={{ aspectRatio: `${MAP_WIDTH}/${mapHeight}` }}
            >
              <svg
                viewBox={`0 0 ${MAP_WIDTH} ${mapHeight}`}
                className="pointer-events-none absolute inset-0 size-full"
                aria-hidden="true"
              >
                <polyline
                  points={pathPoints}
                  fill="none"
                  stroke="var(--muted-foreground)" strokeOpacity="0.6"
                  strokeWidth="10"
                  strokeDasharray="14 14"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 text-center text-muted-foreground"
                style={{ left: `${startPoint.x / MAP_WIDTH * 100}%`, top: `${startPoint.y / mapHeight * 100}%` }}
              >
                <div className="mx-auto flex size-12 items-center justify-center rounded-full border-4 border-dashed border-muted-foreground/60 bg-background/70">
                  <Flag className="size-5" />
                </div>
                <span className="mt-1 block text-xs font-bold">Inicio</span>
              </div>

              {routeStages.map((module, index) => {
                const point = modulePoints[index]
                const stagePeople = visiblePeople.filter((person) =>
                  summaryByPerson.get(person.id)?.currentModuleId === module.id
                )
                return (
                  <RouteNode
                    key={module.id}
                    point={point}
                    mapHeight={mapHeight}
                    index={index}
                    title={module.name}
                    people={stagePeople}
                    summaryByPerson={summaryByPerson}
                    onSelectPerson={onSelectPerson}
                  />
                )
              })}

              <RouteNode
                point={goalPoint}
                mapHeight={mapHeight}
                index={routeStages.length}
                title="Ruta completada"
                people={visiblePeople.filter((person) => summaryByPerson.get(person.id)?.completedRoute)}
                summaryByPerson={summaryByPerson}
                onSelectPerson={onSelectPerson}
                goal
              />
            </div>
          </div>
          <p className="px-3 pb-1 pt-2 text-center text-xs text-muted-foreground sm:hidden">
            Desliza el mapa hacia los lados para ver todo el recorrido.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
        <span>{activePeople.length} estudiantes activos</span>
        <span>{routeStages.length} etapas de formación</span>
        <span>Selecciona un avatar para abrir su ruta</span>
      </div>
      <p className="text-center text-xs text-muted-foreground">
        La ubicación representa avance formativo registrado; no expresa rango espiritual ni importancia dentro de la iglesia.
      </p>
    </section>
  )
}

function RouteNode({
  point,
  mapHeight,
  index,
  title,
  people,
  summaryByPerson,
  onSelectPerson,
  goal = false,
}: {
  point: MapPoint
  mapHeight: number
  index: number
  title: string
  people: Person[]
  summaryByPerson: Map<string, PersonProgressSummary>
  onSelectPerson: (personId: string) => void
  goal?: boolean
}) {
  const visibleAvatars = people.slice(0, 5)
  const remaining = people.length - visibleAvatars.length
  const orbitPositions = [
    '-left-5 -top-4',
    '-right-5 -top-4',
    '-left-7 top-6',
    '-right-7 top-6',
    'left-1/2 top-10 -translate-x-1/2',
  ]

  return (
    <div
      data-route-node
      className="group absolute z-10 -translate-x-1/2 -translate-y-1/2"
      style={{ left: `${point.x / MAP_WIDTH * 100}%`, top: `${point.y / mapHeight * 100}%` }}
    >
      <div className="absolute bottom-[calc(100%+7px)] left-1/2 max-w-40 -translate-x-1/2 whitespace-nowrap rounded-full bg-background px-2.5 py-1 text-xs font-semibold text-foreground shadow-sm">
        {title}
      </div>
      <div
        className={cn(
          'relative flex size-14 items-center justify-center rounded-full border-b-4 bg-gradient-to-br text-xl font-black text-white shadow-lg ring-4 sm:size-16',
          goal
            ? 'border-gold from-gold to-gold/80 text-warning-foreground ring-gold/30'
            : `border-primary/30 ${NODE_COLORS[index % NODE_COLORS.length]}`
        )}
      >
        {goal ? <Trophy className="size-7" /> : index + 1}
        {visibleAvatars.map((person, avatarIndex) => (
          <button
            key={person.id}
            type="button"
            data-student-avatar
            title={`${person.first_name} ${person.last_name} · ${summaryByPerson.get(person.id)?.progressPercentage ?? 0}%`}
            onClick={() => onSelectPerson(person.id)}
            className={cn(
              'absolute z-20 flex size-9 items-center justify-center overflow-hidden rounded-full border-2 border-background bg-primary text-[10px] font-bold text-primary-foreground shadow-md transition hover:z-30 hover:scale-125 focus-visible:z-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              orbitPositions[avatarIndex]
            )}
          >
            {person.avatar_url ? (
              <img src={person.avatar_url} alt="" className="size-full object-cover" />
            ) : (
              <span>{person.first_name[0] ?? ''}{person.last_name[0] ?? ''}</span>
            )}
          </button>
        ))}
        {remaining > 0 && (
          <span className="absolute left-1/2 top-10 z-30 flex size-9 -translate-x-1/2 items-center justify-center rounded-full border-2 border-background bg-muted-foreground text-[10px] font-bold text-background shadow-md">
            +{remaining}
          </span>
        )}
      </div>

      {people.length > 0 && (
        <div className="pointer-events-none absolute left-1/2 top-[calc(100%+34px)] z-40 hidden w-48 -translate-x-1/2 rounded-xl bg-foreground p-2.5 text-background shadow-xl group-hover:block group-focus-within:block">
          <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-background/70">En esta etapa</p>
          {people.map((person) => (
            <div key={person.id} className="flex items-center justify-between gap-2 py-0.5 text-xs">
              <span className="truncate">{person.first_name} {person.last_name}</span>
              <span className="shrink-0 text-gold">{summaryByPerson.get(person.id)?.progressPercentage ?? 0}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ProgressBar({ percent }: { percent: number }) {
  return (
    <>
      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted md:h-2" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
        <span className="block h-full bg-primary" style={{ width: `${percent}%` }} />
      </span>
      <b className="min-w-9 text-right text-xs font-semibold">{percent}%</b>
    </>
  )
}

function CompletedBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">
      <Check className="size-3" strokeWidth={3} aria-hidden="true" /> Ruta completada
    </span>
  )
}
