import { useState } from 'react'
import { Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { ENROLLMENT_TYPE_LABELS, type EnrollmentType } from './AttemptRow'

type PersonOption = { id: string; first_name: string; last_name: string }

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  moduleName: string
  people: PersonOption[]
  // Personas que ya están en curso en este manual y no se pueden volver a elegir.
  unavailableIds: Set<string>
  pending: boolean
  // Devuelve true si la inscripción se guardó.
  onEnroll: (personIds: string[], type: EnrollmentType) => Promise<boolean>
}

function normalize(value: string) {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('es').trim()
}

export function EnrollDialog({ open, onOpenChange, moduleName, people, unavailableIds, pending, onEnroll }: Props) {
  const [type, setType] = useState<EnrollmentType>('standard')
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [failed, setFailed] = useState(false)

  const visible = people.filter((person) => normalize(`${person.first_name} ${person.last_name}`).includes(normalize(search)))
  const selectable = visible.filter((person) => !unavailableIds.has(person.id)).map((person) => person.id)
  const allSelected = selectable.length > 0 && selectable.every((id) => selectedIds.includes(id))

  function reset() {
    setType('standard')
    setSearch('')
    setSelectedIds([])
    setFailed(false)
  }

  function handleOpenChange(next: boolean) {
    if (!next) reset()
    onOpenChange(next)
  }

  function toggle(id: string) {
    setSelectedIds((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id])
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (selectedIds.length === 0) return
    const saved = await onEnroll(selectedIds, type)
    if (saved) handleOpenChange(false)
    else setFailed(true)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent showCloseButton={false} className="flex h-[min(92dvh,760px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <DialogHeader className="space-y-1 border-b p-4">
            <DialogTitle className="text-lg">Inscribir personas</DialogTitle>
            <DialogDescription>{moduleName}</DialogDescription>
          </DialogHeader>

          <div className="space-y-3 p-4">
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">Tipo de participación</legend>
              <div className="flex rounded-xl bg-muted p-1">
                {(Object.keys(ENROLLMENT_TYPE_LABELS) as EnrollmentType[]).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={type === value}
                    onClick={() => setType(value)}
                    className={cn('min-h-11 flex-1 rounded-lg px-2 text-sm', type === value ? 'bg-background font-semibold shadow-sm' : 'text-muted-foreground')}
                  >
                    {ENROLLMENT_TYPE_LABELS[value]}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input value={search} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setSearch(event.target.value)} placeholder="Buscar por nombre…" aria-label="Buscar persona" autoComplete="off" spellCheck={false} className="h-12 pl-10" />
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{selectable.length} personas disponibles</span>
              <Button type="button" variant="ghost" className="font-semibold text-primary" disabled={selectable.length === 0} onClick={() => setSelectedIds((current) => allSelected ? current.filter((id) => !selectable.includes(id)) : Array.from(new Set([...current, ...selectable])))}>
                {allSelected ? 'Quitar visibles' : 'Seleccionar visibles'}
              </Button>
            </div>
          </div>

          <ul className="min-h-0 flex-1 overflow-y-auto border-t">
            {visible.length === 0 ? (
              <li className="p-8 text-center text-sm text-muted-foreground">No se encontraron personas.</li>
            ) : visible.map((person) => {
              const unavailable = unavailableIds.has(person.id)
              const checked = selectedIds.includes(person.id)
              return (
                <li key={person.id} className="border-b last:border-b-0">
                  <label className={cn('flex min-h-14 items-center gap-3.5 px-4', unavailable ? 'cursor-not-allowed text-muted-foreground' : 'cursor-pointer hover:bg-muted/40', checked && 'bg-secondary')}>
                    <input type="checkbox" checked={checked} disabled={unavailable} onChange={() => toggle(person.id)} className="size-6 shrink-0 accent-primary" />
                    <span className={cn('min-w-0 flex-1 truncate text-base', !unavailable && 'font-semibold')}>{person.last_name}, {person.first_name}</span>
                    {unavailable && <span className="text-xs">Ya está en curso</span>}
                  </label>
                </li>
              )
            })}
          </ul>

          <div className="space-y-2 border-t p-3">
            {failed && <p role="alert" className="text-sm text-destructive">No se pudieron registrar las inscripciones. Inténtalo de nuevo.</p>}
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="h-13" onClick={() => handleOpenChange(false)}>Cancelar</Button>
              <Button type="submit" className="h-13 flex-1 text-base" disabled={pending || selectedIds.length === 0}>
                {selectedIds.length === 0 ? 'Elige al menos una persona' : `Inscribir ${selectedIds.length} ${selectedIds.length === 1 ? 'persona' : 'personas'}`}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
