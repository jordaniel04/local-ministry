import { useState } from 'react'
import { Search, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { usePeople } from '@/features/people/hooks/usePeople'
import { useAssignLeader, useRemoveLeader } from '../hooks/useMinistries'
import type { MinistryWithLeaders } from '../types'

type Props = {
  ministry: MinistryWithLeaders
}

function normalize(value: string) {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('es').trim()
}

export function LeaderAssigner({ ministry }: Props) {
  const { data: allPeople } = usePeople()
  const assignLeader = useAssignLeader()
  const removeLeader = useRemoveLeader()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')

  const assignedIds = new Set(ministry.leaders.map((leader) => leader.person_id))

  // Solo miembros activos que aún no lideran este ministerio.
  const available = (allPeople ?? []).filter(
    (person) => person.is_active && person.person_type === 'member' && !assignedIds.has(person.id),
  )
  const filtered = available.filter((person) =>
    normalize(`${person.first_name ?? ''} ${person.last_name ?? ''}`).includes(normalize(search)))

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (!next) setSearch('')
  }

  async function handleAssign(personId: string) {
    await assignLeader.mutateAsync({ ministryId: ministry.id, personId })
    handleOpenChange(false)
  }

  return (
    <div className="space-y-2.5">
      {ministry.leaders.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sin líderes asignados.</p>
      ) : (
        <ul className="space-y-2">
          {ministry.leaders.map((leader) => {
            const name = [leader.last_name, leader.first_name].filter(Boolean).join(', ') || 'Sin nombre'
            return (
              <li key={leader.id} className="flex min-h-12 items-center justify-between gap-3 rounded-xl border bg-background px-3">
                <span className="min-w-0 truncate font-medium">{name}</span>
                <Button
                  type="button"
                  variant="ghost"
                  className="font-semibold text-primary"
                  onClick={() => removeLeader.mutate(leader.id)}
                  disabled={removeLeader.isPending}
                  aria-label={`Quitar a ${name} como líder`}
                >
                  Quitar
                </Button>
              </li>
            )
          })}
        </ul>
      )}

      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
        disabled={available.length === 0}
        className="h-12 w-full border-primary font-semibold text-primary md:h-11"
      >
        <UserPlus className="size-4" aria-hidden="true" />
        {available.length === 0 ? 'No hay miembros disponibles' : 'Asignar líder'}
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="flex h-[min(80dvh,620px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-md">
          <DialogHeader className="space-y-1 border-b p-4">
            <DialogTitle className="text-lg">Asignar líder</DialogTitle>
            <DialogDescription>{ministry.name}</DialogDescription>
          </DialogHeader>
          <div className="relative p-3">
            <Search className="pointer-events-none absolute left-6 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              value={search}
              onChange={(event: React.ChangeEvent<HTMLInputElement>) => setSearch(event.target.value)}
              placeholder="Buscar miembro…"
              aria-label="Buscar miembro"
              autoComplete="off"
              spellCheck={false}
              className="h-12 pl-10"
            />
          </div>
          <ul className="min-h-0 flex-1 overflow-y-auto border-t">
            {filtered.length === 0 ? (
              <li className="p-8 text-center text-sm text-muted-foreground">{search ? 'Sin resultados' : 'No hay miembros disponibles'}</li>
            ) : filtered.map((person) => (
              <li key={person.id} className="border-b last:border-b-0">
                <button
                  type="button"
                  onClick={() => void handleAssign(person.id)}
                  disabled={assignLeader.isPending}
                  className="flex min-h-14 w-full flex-col justify-center px-4 text-left hover:bg-muted/40 disabled:opacity-50"
                >
                  <span className="font-semibold">{person.last_name}, {person.first_name}</span>
                  {person.phone && <span className="text-xs text-muted-foreground">{person.phone}</span>}
                </button>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  )
}
