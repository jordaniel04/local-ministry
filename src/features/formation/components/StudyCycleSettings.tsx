import { useState } from 'react'
import { Check, Plus } from 'lucide-react'
import { ChipPicker } from '@/components/ChipPicker'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useFormationRoutes, useRouteModules } from '../hooks/useRoutes'
import { useModules } from '../hooks/useFormation'
import { useActivateStudyCycle, useAddModuleToStudyCycle, useCreateStudyCycle, useStudyCycles, useStudyCycleModules, useUpdateStudyCycle, useUpdateStudyCycleModuleStatus } from '../hooks/useStudyCycles'

type ModuleStatus = 'pending' | 'active' | 'completed' | 'paused'

const MODULE_STATUS_LABELS: Record<ModuleStatus, string> = {
  pending: 'Pendiente',
  active: 'Activo',
  completed: 'Terminado',
  paused: 'Pausado',
}

type DialogMode = 'create' | 'edit' | null

export function StudyCycleSettings() {
  const { data: routes = [], isLoading: routeLoading, error: routeError } = useFormationRoutes()
  const { data: cycles = [] } = useStudyCycles()
  const activeCycle = cycles.find((cycle) => cycle.status === 'active')
  const [creationRouteId, setCreationRouteId] = useState('')
  const creationRoute = routes.find((item) => item.id === creationRouteId && item.is_active)
    ?? routes.find((item) => item.id === activeCycle?.route_id && item.is_active)
    ?? routes.find((item) => item.key === 'local-miramar' && item.is_active)
    ?? routes.find((item) => item.is_active)
  const { data: modules = [], isLoading: modulesLoading } = useModules()
  const createCycle = useCreateStudyCycle()
  const activateCycle = useActivateStudyCycle()
  const updateCycle = useUpdateStudyCycle()
  const updateModule = useUpdateStudyCycleModuleStatus()
  const addModuleMutation = useAddModuleToStudyCycle()
  const [selectedCycleId, setSelectedCycleId] = useState<string | null>(null)
  const [dialog, setDialog] = useState<DialogMode>(null)
  const [name, setName] = useState('')
  const [startsOn, setStartsOn] = useState('')
  const [message, setMessage] = useState('')
  const [dialogError, setDialogError] = useState('')

  const selectedCycle = cycles.find((cycle) => cycle.id === selectedCycleId) ?? activeCycle ?? cycles[0]
  const selectedCycleRoute = routes.find((item) => item.id === selectedCycle?.route_id)
  const { data: cycleModules = [] } = useStudyCycleModules(selectedCycle?.id ?? null)
  const { data: creationRouteModules = [], isLoading: creationModulesLoading } = useRouteModules(creationRoute?.id ?? null)
  const { data: routeModules = [], isLoading: routeModulesLoading, error: routeModulesError } = useRouteModules(selectedCycle?.route_id ?? null)
  const availableModules = routeModules
    .map((entry) => ({ module: modules.find((module) => module.id === entry.module_id), orderIndex: entry.order_index }))
    .filter((entry) => entry.module?.is_active)

  function openDialog(mode: 'create' | 'edit') {
    setDialogError('')
    setName(mode === 'edit' && selectedCycle ? selectedCycle.name : '')
    setStartsOn(mode === 'edit' && selectedCycle ? selectedCycle.starts_on ?? '' : '')
    setDialog(mode)
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!name.trim()) return
    setDialogError('')
    try {
      if (dialog === 'create') {
        if (!creationRoute || creationRouteModules.length === 0) return
        const cycle = await createCycle.mutateAsync({ route_id: creationRoute.id, name: name.trim(), starts_on: startsOn || null })
        setSelectedCycleId(cycle.id)
      } else if (selectedCycle) {
        await updateCycle.mutateAsync({ id: selectedCycle.id, name: name.trim(), starts_on: startsOn || null })
      }
      setDialog(null)
    } catch {
      setDialogError(dialog === 'create' ? 'No se pudo crear el ciclo. Revisa la conexión y vuelve a intentar.' : 'No se pudo guardar el ciclo.')
    }
  }

  async function activate() {
    if (!selectedCycle || cycleModules.length === 0) return
    setMessage('')
    try {
      await activateCycle.mutateAsync(selectedCycle.id)
      setMessage(`Ahora está en curso ${selectedCycle.name}. Su ruta determina los manuales de formación.`)
    } catch {
      setMessage('No se pudo iniciar el ciclo. Comprueba que tenga manuales y que la migración esté aplicada.')
    }
  }

  async function addModule(moduleId: string, orderIndex: number) {
    if (!selectedCycle) return
    setMessage('')
    try {
      await addModuleMutation.mutateAsync({ studyCycleId: selectedCycle.id, moduleId, orderIndex })
    } catch {
      setMessage('No se pudo agregar el manual al ciclo.')
    }
  }

  async function changeStatus(moduleId: string, status: ModuleStatus) {
    if (!selectedCycle) return
    setMessage('')
    try {
      await updateModule.mutateAsync({ studyCycleId: selectedCycle.id, moduleId, status })
    } catch {
      setMessage('No se pudo actualizar el estado del manual.')
    }
  }

  const isActive = selectedCycle?.status === 'active'
  const activeRoutes = routes.filter((item) => item.is_active)

  return (
    <div className="space-y-4">
      <Button type="button" onClick={() => openDialog('create')} disabled={routeLoading || activeRoutes.length === 0} className="h-12 w-full md:ml-auto md:flex md:h-11 md:w-auto md:px-5">
        <Plus className="size-4" aria-hidden="true" /> Nuevo ciclo
      </Button>

      {routeError && <p role="alert" className="text-sm text-destructive">No se pudieron cargar las rutas. No es posible crear ciclos.</p>}
      {message && <p role="status" className="rounded-lg bg-secondary px-4 py-3 text-sm">{message}</p>}

      {cycles.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">Todavía no hay ciclos. Crea el primero.</p>
      ) : (
        <>
          <ChipPicker
            label="Ciclo"
            items={cycles.map((cycle) => ({ id: cycle.id, label: `${cycle.name}${cycle.status === 'active' ? ' · En curso' : ''}` }))}
            value={selectedCycle?.id}
            onChange={(id) => { setSelectedCycleId(id); setMessage('') }}
          />

          {selectedCycle && (
            <>
              <section className="flex items-start justify-between gap-3 rounded-2xl border p-4">
                <div className="min-w-0">
                  <h2 className="text-xl font-bold">{selectedCycle.name}</h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    Ruta: {selectedCycleRoute?.name ?? 'No disponible'}{selectedCycle.starts_on ? ` · Inicio ${new Date(`${selectedCycle.starts_on}T12:00:00`).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}
                  </p>
                  <span className={isActive
                    ? 'mt-2 inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground'
                    : 'mt-2 inline-flex rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground'}>
                    {isActive && <Check className="size-3" strokeWidth={3} aria-hidden="true" />}
                    {isActive ? 'En curso' : selectedCycle.status === 'paused' ? 'No está en curso' : 'Cerrado'}
                  </span>
                </div>
                <Button type="button" variant="ghost" className="font-semibold text-primary" onClick={() => openDialog('edit')}>Editar</Button>
              </section>

              {!isActive && (
                <div className="space-y-2.5 rounded-2xl border border-gold/40 bg-gold/10 p-4">
                  <p className="text-sm text-warning-foreground">
                    {cycleModules.length === 0 ? 'Este ciclo no está en curso. Para iniciarlo debe tener al menos un manual.' : 'Este ciclo no está en curso.'}
                  </p>
                  <Button type="button" className="h-12 w-full md:h-11 md:w-auto" onClick={() => void activate()} disabled={cycleModules.length === 0 || activateCycle.isPending}>
                    Poner este ciclo en curso
                  </Button>
                </div>
              )}

              <section className="space-y-2">
                <h2 className="text-base font-semibold">Manuales del ciclo</h2>
                {routeModulesError ? (
                  <p role="alert" className="text-sm text-destructive">No se pudieron cargar los manuales de la ruta.</p>
                ) : routeModulesLoading || modulesLoading ? (
                  <div className="h-32 animate-pulse rounded-2xl bg-muted" />
                ) : availableModules.length === 0 ? (
                  <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">Esta ruta aún no tiene manuales activos.</p>
                ) : (
                  <ul className="overflow-hidden rounded-2xl border">
                    {availableModules.map(({ module, orderIndex }) => {
                      if (!module) return null
                      const item = cycleModules.find((entry: { module_id: string; status: string }) => entry.module_id === module.id)
                      return (
                        <li key={module.id} className="flex min-h-16 items-center justify-between gap-3 border-b px-3.5 py-2 last:border-b-0">
                          <span className="min-w-0 flex-1 font-semibold">{module.name}</span>
                          {item ? (
                            <select
                              aria-label={`Estado de ${module.name}`}
                              value={item.status}
                              onChange={(event) => void changeStatus(module.id, event.target.value as ModuleStatus)}
                              className="h-11 shrink-0 rounded-lg border border-input bg-background px-3 text-sm"
                            >
                              {(Object.keys(MODULE_STATUS_LABELS) as ModuleStatus[]).map((value) => <option key={value} value={value}>{MODULE_STATUS_LABELS[value]}</option>)}
                            </select>
                          ) : (
                            <Button type="button" variant="outline" className="h-11 border-primary px-4 font-semibold text-primary" onClick={() => void addModule(module.id, orderIndex)}>Agregar</Button>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </section>
            </>
          )}
        </>
      )}

      <Dialog open={dialog !== null} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{dialog === 'create' ? 'Nuevo ciclo de estudio' : 'Editar ciclo'}</DialogTitle>
            <DialogDescription>{dialog === 'create' ? 'El ciclo usará únicamente los manuales de la ruta elegida.' : 'Cambia el nombre o la fecha de inicio.'}</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-3">
            <label className="block text-sm font-semibold">Nombre del ciclo
              <Input className="mt-1.5 h-12 font-normal" value={name} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setName(event.target.value)} placeholder="Ejemplo: Ciclo 2026 - 2027" required />
            </label>
            <label className="block text-sm font-semibold">Fecha de inicio
              <Input className="mt-1.5 h-12 font-normal" type="date" value={startsOn} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setStartsOn(event.target.value)} />
            </label>
            {dialog === 'create' && (
              <label className="block text-sm font-semibold">Ruta de formación
                <select value={creationRoute?.id ?? ''} onChange={(event) => setCreationRouteId(event.target.value)} className="mt-1.5 h-12 w-full rounded-lg border border-input bg-background px-3 text-base font-normal">
                  <option value="" disabled>Seleccionar ruta…</option>
                  {activeRoutes.map((item) => <option key={item.id} value={item.id}>{item.name} · Versión {item.version}</option>)}
                </select>
                {creationRoute && !creationModulesLoading && creationRouteModules.length === 0 && (
                  <span className="mt-1 block text-xs font-normal text-warning-foreground">Agrega al menos un manual a esta ruta antes de crear el ciclo.</span>
                )}
              </label>
            )}
            {dialogError && <p role="alert" className="text-sm text-destructive">{dialogError}</p>}
            <div className="flex gap-2 pt-1">
              <Button type="button" variant="outline" className="h-12" onClick={() => setDialog(null)}>Cancelar</Button>
              <Button type="submit" className="h-12 flex-1" disabled={createCycle.isPending || updateCycle.isPending || (dialog === 'create' && (!creationRoute || creationModulesLoading || creationRouteModules.length === 0))}>
                {dialog === 'create' ? 'Crear ciclo' : 'Guardar cambios'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
