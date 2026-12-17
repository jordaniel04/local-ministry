import { useState } from 'react'
import { UserMinus, UserPlus } from 'lucide-react'
import { useConfirm } from '@/components/useConfirm'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { useExcludedPeople, useExcludePerson, useReinstatePerson } from '../hooks/useExcludedPeople'
import { usePeople } from '../hooks/usePeople'

const today = () => new Date().toLocaleDateString('en-CA')

function formatDate(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString('es', { day: '2-digit', month: 'long', year: 'numeric' })
}

function normalize(value: string) {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('es')
}

// Administración → Personas dadas de baja: única pantalla donde se ven; desde aquí también se reactivan.
export function ExcludedPeopleManager() {
  const confirm = useConfirm()
  const excluded = useExcludedPeople()
  const people = usePeople()
  const exclude = useExcludePerson()
  const reinstate = useReinstatePerson()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [personId, setPersonId] = useState('')
  const [excludedOn, setExcludedOn] = useState(today())
  const [reason, setReason] = useState('')

  const matches = (people.data ?? [])
    .filter((person) => normalize(`${person.first_name} ${person.last_name}`).includes(normalize(search.trim())))
    .slice(0, 8)
  const selected = (people.data ?? []).find((person) => person.id === personId)
  const canSubmit = Boolean(selected && excludedOn && reason.trim())

  function reset() {
    setOpen(false)
    setSearch('')
    setPersonId('')
    setExcludedOn(today())
    setReason('')
    exclude.reset()
  }

  async function submit() {
    if (!selected || !canSubmit) return
    const accepted = await confirm({
      title: `¿Dar de baja a ${selected.first_name} ${selected.last_name}?`,
      description: 'Dejará de verse en toda la app, con su asistencia, matrículas y tareas. Podrás reactivarlo desde esta pantalla.',
      confirmLabel: 'Dar de baja',
    })
    if (!accepted) return
    try {
      await exclude.mutateAsync({ personId: selected.id, excludedOn, reason: reason.trim() })
      reset()
    } catch {
      // El mensaje del servidor se muestra debajo del formulario.
    }
  }

  async function handleReinstate(id: string, name: string) {
    const accepted = await confirm({
      title: `¿Reactivar a ${name}?`,
      description: 'Volverá a verse en la app con todo su historial.',
      confirmLabel: 'Reactivar',
      destructive: false,
    })
    if (!accepted) return
    try {
      await reinstate.mutateAsync(id)
    } catch {
      // El mensaje del servidor se muestra arriba de la lista.
    }
  }

  return (
    <div className="space-y-5">
      {!open ? (
        <Button type="button" className="h-12 gap-2" onClick={() => setOpen(true)}>
          <UserMinus aria-hidden="true" />Dar de baja a alguien
        </Button>
      ) : (
        <section aria-labelledby="baja-title" className="space-y-4 rounded-2xl border bg-card p-4 md:p-5">
          <h2 id="baja-title" className="font-semibold">Dar de baja</h2>
          <fieldset disabled={exclude.isPending} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="baja-search" className="text-sm font-medium">Persona</label>
              <Input id="baja-search" placeholder="Buscar por nombre" value={search} onChange={(event) => setSearch(event.target.value)} />
              {people.isPending && <p role="status" className="text-sm text-muted-foreground">Cargando personas…</p>}
              {search.trim() && matches.length === 0 && <p className="text-sm text-muted-foreground">Nadie coincide con esa búsqueda.</p>}
              {search.trim() && matches.length > 0 && (
                <ul role="radiogroup" aria-label="Personas encontradas" className="divide-y overflow-hidden rounded-xl border">
                  {matches.map((person) => (
                    <li key={person.id}>
                      <button type="button" role="radio" aria-checked={person.id === personId} onClick={() => setPersonId(person.id)}
                        className={cn('flex min-h-11 w-full items-center px-3 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          person.id === personId ? 'bg-accent font-semibold' : 'hover:bg-muted/40')}>
                        {person.last_name}, {person.first_name}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {selected && <p className="text-sm">Seleccionada: <span className="font-semibold">{selected.last_name}, {selected.first_name}</span></p>}
            </div>
            <div className="space-y-1">
              <label htmlFor="baja-fecha" className="text-sm font-medium">Fecha de baja</label>
              <Input id="baja-fecha" type="date" max={today()} value={excludedOn} onChange={(event) => setExcludedOn(event.target.value)} className="max-w-48" />
            </div>
            <div className="space-y-1">
              <label htmlFor="baja-motivo" className="text-sm font-medium">Motivo</label>
              <Textarea id="baja-motivo" rows={3} value={reason} onChange={(event) => setReason(event.target.value)} />
            </div>
          </fieldset>
          {exclude.isError && <p role="alert" className="text-sm text-destructive">{exclude.error.message}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="destructive" disabled={!canSubmit || exclude.isPending} onClick={() => void submit()}>
              {exclude.isPending ? 'Guardando…' : 'Dar de baja'}
            </Button>
            <Button type="button" variant="ghost" onClick={reset}>Cancelar</Button>
          </div>
        </section>
      )}

      <section aria-labelledby="excluidos-title" className="space-y-2">
        <h2 id="excluidos-title" className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Dados de baja{excluded.data ? ` (${excluded.data.length})` : ''}
        </h2>
        {reinstate.isError && <p role="alert" className="text-sm text-destructive">{reinstate.error.message}</p>}
        {excluded.isPending && <p role="status" className="text-sm text-muted-foreground">Cargando…</p>}
        {excluded.isError && <p role="alert" className="text-sm text-destructive">No se pudo cargar la lista.</p>}
        {excluded.isSuccess && excluded.data.length === 0 && (
          <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">Nadie está dado de baja.</p>
        )}
        {excluded.isSuccess && excluded.data.length > 0 && (
          <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
            {excluded.data.map((person) => {
              const name = `${person.first_name} ${person.last_name}`
              return (
                <li key={person.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{person.last_name}, {person.first_name}</p>
                    <p className="text-sm text-muted-foreground">Baja el {formatDate(person.excluded_on)}</p>
                    <p className="text-sm">{person.exclusion_reason}</p>
                  </div>
                  <Button type="button" variant="outline" className="h-11 gap-2" disabled={reinstate.isPending} onClick={() => void handleReinstate(person.id, name)}>
                    <UserPlus aria-hidden="true" />Reactivar
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
