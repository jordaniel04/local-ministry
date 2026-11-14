import { useState } from 'react'
import { Check, ChevronDown, ChevronUp, Clock, Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useConfirm } from '@/components/useConfirm'
import { cn } from '@/lib/utils'
import { useDeleteMinistry, useMinistries } from '../hooks/useMinistries'
import { MinistryForm } from './MinistryForm'
import { LeaderAssigner } from './LeaderAssigner'
import type { MinistryWithLeaders } from '../types'

function normalize(value: string) {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('es').trim()
}

function leaderNames(ministry: MinistryWithLeaders) {
  return ministry.leaders.map((leader) => `${leader.last_name}, ${leader.first_name}`.trim())
}

function LeaderChip({ hasLeader }: { hasLeader: boolean }) {
  const Icon = hasLeader ? Check : Clock
  return (
    <span className={cn(
      'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold',
      hasLeader ? 'bg-accent text-accent-foreground' : 'bg-gold/15 text-warning-foreground',
    )}>
      <Icon className="size-3.5" aria-hidden="true" />
      {hasLeader ? 'Con líder' : 'Sin líder'}
    </span>
  )
}

type DetailProps = {
  ministry: MinistryWithLeaders
  onEdit: () => void
  onDelete: () => void
  deleting: boolean
}

function MinistryDetail({ ministry, onEdit, onDelete, deleting }: DetailProps) {
  return (
    <div className="space-y-3">
      {ministry.description && <p className="text-sm text-muted-foreground">{ministry.description}</p>}
      <h3 className="text-sm font-semibold text-secondary-foreground">Líderes</h3>
      <LeaderAssigner ministry={ministry} />
      <div className="flex gap-2.5 border-t pt-3">
        <Button type="button" variant="outline" className="flex-1" onClick={onEdit}>Editar</Button>
        <Button type="button" variant="outline" className="flex-1 text-destructive hover:text-destructive" onClick={onDelete} disabled={deleting}>Eliminar</Button>
      </div>
    </div>
  )
}

export function MinistriesList() {
  const { data: ministries, isLoading, error } = useMinistries()
  const deleteMinistry = useDeleteMinistry()
  const confirm = useConfirm()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<MinistryWithLeaders | undefined>()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showInactive, setShowInactive] = useState(false)
  const [search, setSearch] = useState('')

  if (error) return <p role="alert" className="text-sm text-destructive">Error al cargar ministerios.</p>

  const matches = (ministry: MinistryWithLeaders) => normalize(ministry.name).includes(normalize(search))
  const all = ministries ?? []
  const active = all.filter((ministry) => ministry.is_active && matches(ministry))
  const inactive = all.filter((ministry) => !ministry.is_active && matches(ministry))
  const activeTotal = all.filter((ministry) => ministry.is_active)
  const withoutLeader = activeTotal.filter((ministry) => ministry.leaders.length === 0).length
  const selected = all.find((ministry) => ministry.id === selectedId)

  function openEdit(ministry: MinistryWithLeaders) {
    setEditing(ministry)
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditing(undefined)
  }

  async function handleDelete(ministry: MinistryWithLeaders) {
    if (!(await confirm({ title: `¿Eliminar el ministerio "${ministry.name}"?`, description: 'También quitará sus asignaciones de líderes.' }))) return
    await deleteMinistry.mutateAsync(ministry.id)
    setSelectedId(null)
  }

  const detailFor = (ministry: MinistryWithLeaders) => (
    <MinistryDetail ministry={ministry} onEdit={() => openEdit(ministry)} onDelete={() => void handleDelete(ministry)} deleting={deleteMinistry.isPending} />
  )

  function renderRow(ministry: MinistryWithLeaders) {
    const names = leaderNames(ministry)
    const hasLeader = names.length > 0
    const isSelected = selectedId === ministry.id
    return (
      <li key={ministry.id} className={cn('border-b last:border-b-0', isSelected && 'bg-secondary md:bg-accent md:shadow-[inset_3px_0_0_var(--gold)]', !hasLeader && !isSelected && 'bg-gold/10')}>
        <button
          type="button"
          aria-expanded={isSelected}
          onClick={() => setSelectedId(isSelected ? null : ministry.id)}
          className="flex min-h-[4.5rem] w-full items-center gap-3 px-3.5 py-2.5 text-left md:grid md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.2fr)_8rem] md:gap-4 md:px-5"
        >
          <span className="min-w-0 flex-1 md:contents">
            <span className="block truncate text-base font-semibold md:text-[15px]">{ministry.name}</span>
            <span className="block truncate text-sm text-muted-foreground md:hidden">
              {hasLeader ? `Líder: ${names[0]}${names.length > 1 ? ` +${names.length - 1}` : ''}` : 'Toca para asignar un líder'}
            </span>
            <span className="hidden truncate md:block">{hasLeader ? `${names[0]}${names.length > 1 ? ` +${names.length - 1}` : ''}` : <span className="text-muted-foreground">—</span>}</span>
          </span>
          <LeaderChip hasLeader={hasLeader} />
          {isSelected ? <ChevronUp className="size-5 shrink-0 text-muted-foreground md:hidden" aria-hidden="true" /> : <ChevronDown className="size-5 shrink-0 text-muted-foreground md:hidden" aria-hidden="true" />}
        </button>
        {isSelected && <div className="px-3.5 pb-4 md:hidden">{detailFor(ministry)}</div>}
      </li>
    )
  }

  return (
    <>
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          {activeTotal.length} activos · {withoutLeader} sin líder
        </p>

        <div className="flex gap-2.5">
          <div className="relative flex-1 md:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              value={search}
              onChange={(event: React.ChangeEvent<HTMLInputElement>) => setSearch(event.target.value)}
              placeholder="Buscar ministerio…"
              aria-label="Buscar ministerio"
              autoComplete="off"
              className="h-12 pl-10 md:h-11"
            />
          </div>
          <Button onClick={() => setFormOpen(true)} className="h-12 shrink-0 px-4 md:ml-auto md:h-11 md:px-5">
            <Plus className="size-4 md:hidden" aria-hidden="true" />
            <span className="md:hidden">Nuevo</span>
            <span className="hidden md:inline">Nuevo ministerio</span>
          </Button>
        </div>

        {isLoading ? (
          <div className="h-60 animate-pulse rounded-2xl bg-muted" />
        ) : active.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            {search ? 'Ningún ministerio coincide con la búsqueda.' : 'No hay ministerios registrados aún.'}
          </p>
        ) : (
          <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="overflow-hidden rounded-2xl border">
              <div className="hidden grid-cols-[minmax(0,1.3fr)_minmax(0,1.2fr)_8rem] gap-4 border-b bg-secondary px-5 py-3 text-sm font-semibold text-secondary-foreground md:grid">
                <span>Ministerio</span><span>Líder</span><span>Estado</span>
              </div>
              <ul>{active.map(renderRow)}</ul>
            </div>

            <aside aria-label="Detalle del ministerio" className="hidden rounded-2xl border p-5 md:block">
              {selected && selected.is_active ? (
                <div className="space-y-3">
                  <h2 className="text-xl font-bold">{selected.name}</h2>
                  {detailFor(selected)}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Elige un ministerio para ver sus líderes, editarlo o eliminarlo.</p>
              )}
            </aside>
          </div>
        )}

        {inactive.length > 0 && (
          <div className="space-y-2">
            <button
              type="button"
              aria-expanded={showInactive}
              onClick={() => setShowInactive((value) => !value)}
              className="flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
              {showInactive ? <ChevronUp className="size-4" aria-hidden="true" /> : <ChevronDown className="size-4" aria-hidden="true" />}
              {inactive.length} {inactive.length === 1 ? 'ministerio inactivo' : 'ministerios inactivos'}
            </button>
            {showInactive && (
              <ul className="overflow-hidden rounded-2xl border opacity-70 md:max-w-[calc(100%-23rem)]">
                {inactive.map((ministry) => (
                  <li key={ministry.id} className="flex min-h-14 items-center justify-between gap-3 border-b px-4 last:border-b-0">
                    <span className="truncate font-medium">{ministry.name}</span>
                    <Button type="button" variant="ghost" className="text-primary" onClick={() => openEdit(ministry)}>Editar</Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <MinistryForm open={formOpen} onClose={closeForm} ministry={editing} />
    </>
  )
}
