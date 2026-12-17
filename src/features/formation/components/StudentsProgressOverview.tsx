import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ChevronRight, Flag, Play, Search, Sprout, Trophy } from 'lucide-react'
import { gsap } from 'gsap'
import { Input } from '@/components/ui/input'
import { usePeople } from '@/features/people/hooks/usePeople'
import { cn } from '@/lib/utils'
import { useModules } from '../hooks/useFormation'
import { useHistoricalModuleCompletions, useLocalRoute, useModuleEnrollments } from '../hooks/useEnrollment'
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

type StageFilter = 'active' | 'all' | 'done' | 'none' | string

type PersonRoute = {
  summary: PersonProgressSummary
  doneIds: Set<string>
  involved: boolean
}

export function StudentsProgressOverview({ onSelectPerson }: Props) {
  const [search, setSearch] = useState('')
  const [view, setView] = useState<'list' | 'map'>('list')
  const [stage, setStage] = useState<StageFilter>('active')
  const [animationRun, setAnimationRun] = useState(0)
  const boardRef = useRef<HTMLDivElement>(null)
  const { data: people, isLoading: peopleLoading } = usePeople()
  const { data: modules, isLoading: modulesLoading } = useModules()
  const { data: route, isLoading: routeLoading } = useLocalRoute()
  const { data: routeModules = [], isLoading: routeModulesLoading } = useRouteModules(route?.id ?? null)
  const { data: enrollments = [], isLoading: enrollmentsLoading } = useModuleEnrollments()
  const { data: historical = [], isLoading: historicalLoading } = useHistoricalModuleCompletions(route?.id ?? null)
  const activePeople = useMemo(() => (people ?? []).filter((person) => person.is_active), [people])
  const routeStages = useMemo(() => routeModules
    .map((entry) => modules?.find((module) => module.id === entry.module_id))
    .filter((module): module is NonNullable<typeof modules>[number] => Boolean(module?.is_active)),
  [routeModules, modules])

  const routeByPerson = useMemo(() => {
    const total = routeStages.length
    const stageIds = routeStages.map((module) => module.id)
    const doneBy = new Map<string, Set<string>>()
    const currentBy = new Map<string, Set<string>>()
    const add = (map: Map<string, Set<string>>, personId: string, moduleId: string) => {
      const set = map.get(personId) ?? new Set<string>()
      set.add(moduleId)
      map.set(personId, set)
    }
    for (const row of enrollments) {
      const personId = row.formation_enrollments?.person_id
      if (!personId || !stageIds.includes(row.module_id)) continue
      if (row.status === 'in_progress') add(currentBy, personId, row.module_id)
      else if (row.status === 'completed' && row.final_result !== 'reinforcement') add(doneBy, personId, row.module_id)
    }
    for (const row of historical as { module_id: string | null; validation_result: string | null; formation_enrollments: { person_id: string } | null }[]) {
      const personId = row.formation_enrollments?.person_id
      if (!personId || !row.module_id || !stageIds.includes(row.module_id)) continue
      if (row.validation_result && row.validation_result !== 'validated') continue
      add(doneBy, personId, row.module_id)
    }
    const result = new Map<string, PersonRoute>()
    for (const person of activePeople) {
      const doneIds = doneBy.get(person.id) ?? new Set<string>()
      // Un solo lugar en el mapa: el último manual de la ruta en el que está cursando.
      // Si no cursa ninguno, va al manual siguiente al más avanzado que completó.
      const cursando = stageIds.filter((id) => currentBy.get(person.id)?.has(id) && !doneIds.has(id))
      const lastDone = stageIds.reduce((acc, id, index) => (doneIds.has(id) ? index : acc), -1)
      const current = cursando.length > 0 ? cursando[cursando.length - 1] : (lastDone >= 0 ? stageIds.slice(lastDone + 1).find((id) => !doneIds.has(id)) ?? null : null)
      const completedRoute = total > 0 && stageIds.every((id) => doneIds.has(id))
      result.set(person.id, {
        doneIds,
        involved: doneIds.size > 0 || current !== null,
        summary: {
          personId: person.id,
          completedCount: doneIds.size,
          totalCount: total,
          progressPercentage: total > 0 ? Math.round((doneIds.size / total) * 100) : 0,
          currentModuleId: completedRoute ? null : current,
          currentModuleName: completedRoute ? 'Ruta completada' : routeStages.find((m) => m.id === current)?.name ?? '',
          completedRoute,
        },
      })
    }
    return result
  }, [activePeople, enrollments, historical, routeStages])

  const summaryByPerson = useMemo(
    () => new Map([...routeByPerson].map(([id, value]) => [id, value.summary])),
    [routeByPerson]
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
  const searched = useMemo(() => activePeople.filter((person) =>
    !normalizedSearch || `${person.first_name} ${person.last_name}`
      .toLocaleLowerCase('es')
      .includes(normalizedSearch)
  ), [activePeople, normalizedSearch])
  // En el mapa solo aparecen quienes ya tienen actividad en la ruta.
  const visiblePeople = useMemo(
    () => searched.filter((person) => routeByPerson.get(person.id)?.involved),
    [searched, routeByPerson]
  )
  const isLoading = peopleLoading || modulesLoading || routeLoading || routeModulesLoading || enrollmentsLoading || historicalLoading

  const counts = useMemo(() => {
    const byStage = new Map<string, number>()
    let active = 0
    let completed = 0
    let none = 0
    for (const person of searched) {
      const info = routeByPerson.get(person.id)
      if (!info?.involved) { none += 1; continue }
      if (info.summary.completedRoute) { completed += 1; continue }
      active += 1
      if (info.summary.currentModuleId) byStage.set(info.summary.currentModuleId, (byStage.get(info.summary.currentModuleId) ?? 0) + 1)
    }
    return { byStage, active, completed, none }
  }, [searched, routeByPerson])

  const listPeople = useMemo(() => searched.filter((person) => {
    const info = routeByPerson.get(person.id)
    if (!info) return false
    if (stage === 'none') return !info.involved
    if (!info.involved) return false
    if (stage === 'all') return true
    if (stage === 'done') return info.summary.completedRoute
    if (stage === 'active') return !info.summary.completedRoute
    return !info.summary.completedRoute && info.summary.currentModuleId === stage
  }), [searched, routeByPerson, stage])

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

  const chips: { id: StageFilter; label: string; count: number }[] = [
    { id: 'active', label: 'En curso', count: counts.active },
    ...routeStages.map((module) => ({ id: module.id, label: module.name, count: counts.byStage.get(module.id) ?? 0 })),
    { id: 'done', label: 'Ruta completa', count: counts.completed },
    { id: 'none', label: 'Sin iniciar', count: counts.none },
  ]

  return (
    <section className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        <StatTile label="En curso" value={counts.active} tone="primary" />
        <StatTile label="Ruta completa" value={counts.completed} tone="gold" />
        <StatTile label="Sin iniciar" value={counts.none} tone="muted" />
      </div>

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
          {chips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              aria-pressed={stage === chip.id}
              onClick={() => setStage(chip.id)}
              className={cn('inline-flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm', stage === chip.id ? 'bg-primary font-semibold text-primary-foreground' : 'bg-secondary text-secondary-foreground')}
            >
              {chip.label}
              <span className={cn('rounded-full px-1.5 text-xs font-semibold', stage === chip.id ? 'bg-primary-foreground/20' : 'bg-background/60')}>{chip.count}</span>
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
          <ul className="grid gap-3 md:grid-cols-2">
            {listPeople.map((person) => {
              const info = routeByPerson.get(person.id)
              if (!info) return null
              const { summary, doneIds } = info
              const done = summary.completedRoute
              const idle = !info.involved
              return (
                <li key={person.id}>
                  <button
                    type="button"
                    onClick={() => onSelectPerson(person.id)}
                    className="flex min-h-24 w-full items-center gap-3.5 rounded-2xl border bg-card p-4 text-left transition hover:border-primary/50 hover:bg-muted/40"
                  >
                    <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent text-sm font-bold text-accent-foreground">
                      {person.avatar_url ? <img src={person.avatar_url} alt="" className="size-full object-cover" /> : <>{person.first_name[0] ?? ''}{person.last_name[0] ?? ''}</>}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{person.last_name}, {person.first_name}</span>
                      <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                        {done ? 'Completó toda la ruta' : idle ? 'Aún no inicia la ruta' : summary.currentModuleName || 'Entre manuales'}
                      </span>
                      <span className="mt-2.5 flex items-center gap-2.5">
                        <StageSegments stages={routeStages} doneIds={doneIds} currentId={summary.currentModuleId} />
                        <span className="shrink-0 text-xs font-semibold text-muted-foreground">{summary.completedCount}/{summary.totalCount}</span>
                      </span>
                    </span>
                    {done
                      ? <Trophy className="size-6 shrink-0 text-gold" aria-hidden="true" />
                      : <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />}
                  </button>
                </li>
              )
            })}
          </ul>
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

      <p className="text-center text-xs text-muted-foreground">
        {counts.active + counts.completed} personas en la ruta · {routeStages.length} manuales · La ubicación muestra avance formativo, no rango espiritual.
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
          'relative flex size-14 items-center justify-center rounded-full bg-gradient-to-br text-xl font-black text-white shadow-lg ring-4 sm:size-16',
          goal
            ? 'from-gold to-gold/80 text-warning-foreground ring-gold/30'
            : `${NODE_COLORS[index % NODE_COLORS.length]}`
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

function StatTile({ label, value, tone }: { label: string; value: number; tone: 'primary' | 'gold' | 'muted' }) {
  const Icon = tone === 'primary' ? Sprout : tone === 'gold' ? Trophy : Flag
  return (
    <div className="flex items-center gap-3 rounded-2xl border bg-card p-3.5 md:p-4">
      <span aria-hidden="true" className={cn('flex size-11 shrink-0 items-center justify-center rounded-xl', tone === 'primary' && 'bg-accent text-accent-foreground', tone === 'gold' && 'bg-gold/20 text-warning-foreground', tone === 'muted' && 'bg-muted text-muted-foreground')}>
        <Icon className="size-5" />
      </span>
      <span className="min-w-0">
        <span className="block text-2xl font-bold leading-none">{value}</span>
        <span className="mt-1 block truncate text-xs text-muted-foreground">{label}</span>
      </span>
    </div>
  )
}

function StageSegments({ stages, doneIds, currentId }: { stages: { id: string; name: string }[]; doneIds: Set<string>; currentId: string | null }) {
  return (
    <span className="flex h-2 flex-1 gap-1" role="img" aria-label={`${doneIds.size} de ${stages.length} manuales completados`}>
      {stages.map((module) => (
        <span
          key={module.id}
          title={module.name}
          className={cn('h-full flex-1 rounded-full', doneIds.has(module.id) ? 'bg-primary' : module.id === currentId ? 'bg-gold' : 'bg-muted')}
        />
      ))}
    </span>
  )
}
