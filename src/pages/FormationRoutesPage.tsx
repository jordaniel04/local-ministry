import { useState } from 'react'
import { Check, Plus } from 'lucide-react'
import { AdminPageHeader } from '@/components/AdminPageHeader'
import { ChipPicker } from '@/components/ChipPicker'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { CurriculumManager } from '@/features/formation/components/CurriculumManager'
import { useActiveStudyCycle } from '@/features/formation/hooks/useStudyCycles'
import { useCreateFormationRoute, useFormationRoutes, useUpdateFormationRoute } from '@/features/formation/hooks/useRoutes'

type DialogMode = 'create' | 'edit' | null

export function FormationRoutesPage() {
  const { data: routes = [], isLoading: routesLoading, error: routesError } = useFormationRoutes()
  const { data: activeCycle } = useActiveStudyCycle()
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null)
  const [dialog, setDialog] = useState<DialogMode>(null)
  const [name, setName] = useState('')
  const [version, setVersion] = useState('')
  const [message, setMessage] = useState('')
  const [failed, setFailed] = useState('')
  const createRoute = useCreateFormationRoute()
  const updateRoute = useUpdateFormationRoute()
  const selectedRoute = routes.find((route) => route.id === selectedRouteId) ?? routes.find((route) => route.key === 'local-miramar') ?? routes[0]

  function openDialog(mode: 'create' | 'edit') {
    setFailed('')
    setName(mode === 'edit' && selectedRoute ? selectedRoute.name : '')
    setVersion(mode === 'edit' && selectedRoute ? selectedRoute.version : '')
    setDialog(mode)
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!name.trim() || !version.trim()) return
    setFailed('')
    try {
      if (dialog === 'create') {
        const route = await createRoute.mutateAsync({ name, version })
        setSelectedRouteId(route.id)
        setMessage('Ruta creada. Ahora agrega sus manuales.')
      } else if (selectedRoute) {
        await updateRoute.mutateAsync({ id: selectedRoute.id, name, version })
        setMessage('Nombre y versión de la ruta actualizados.')
      }
      setDialog(null)
    } catch {
      setFailed(dialog === 'create'
        ? 'No se pudo crear la ruta. Revisa los permisos de la base de datos.'
        : 'No se pudo actualizar la ruta. Revisa que la nueva migración esté aplicada.')
    }
  }

  const isCurrent = (routeId: string) => activeCycle?.route_id === routeId

  return (
    <div className="space-y-4">
      <AdminPageHeader title="Rutas de formación" description="Rutas, manuales y lecciones. Úsalas luego en un ciclo de estudio." />

      <Button type="button" onClick={() => openDialog('create')} className="h-12 w-full md:ml-auto md:flex md:h-11 md:w-auto md:px-5">
        <Plus className="size-4" aria-hidden="true" /> Nueva ruta
      </Button>

      {message && <p role="status" className="rounded-lg bg-secondary px-4 py-3 text-sm">{message}</p>}
      {routesError && <p role="alert" className="text-sm text-destructive">No se pudieron cargar las rutas.</p>}

      {routesLoading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-muted" />
      ) : routes.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">Todavía no hay rutas. Crea la primera.</p>
      ) : (
        <>
          <ChipPicker
            label="Ruta"
            items={routes.map((route) => ({ id: route.id, label: `${route.name}${isCurrent(route.id) ? ' · En curso' : ''}` }))}
            value={selectedRoute?.id}
            onChange={(id) => { setSelectedRouteId(id); setMessage('') }}
          />
          {selectedRoute && (
            <>
              <section className="flex items-start justify-between gap-3 rounded-2xl border p-4">
                <div className="min-w-0">
                  <h2 className="text-xl font-bold">{selectedRoute.name}</h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">Versión {selectedRoute.version}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {isCurrent(selectedRoute.id) && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">
                        <Check className="size-3" strokeWidth={3} aria-hidden="true" /> En curso
                      </span>
                    )}
                    {!selectedRoute.is_active && <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">Inactiva</span>}
                  </div>
                </div>
                <Button type="button" variant="ghost" className="font-semibold text-primary" onClick={() => openDialog('edit')}>Editar</Button>
              </section>
              <CurriculumManager key={selectedRoute.id} route={selectedRoute} />
            </>
          )}
        </>
      )}

      <Dialog open={dialog !== null} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{dialog === 'create' ? 'Nueva ruta' : 'Editar ruta'}</DialogTitle>
            <DialogDescription>{dialog === 'create' ? 'Después podrás agregar sus manuales y lecciones.' : 'Cambia el nombre o la versión.'}</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-3">
            <label className="block text-sm font-semibold">Nombre de la ruta
              <Input className="mt-1.5 h-12 font-normal" value={name} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setName(event.target.value)} required placeholder="Ejemplo: Ruta de formación 2027" />
            </label>
            <label className="block text-sm font-semibold">Versión
              <Input className="mt-1.5 h-12 font-normal" value={version} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setVersion(event.target.value)} required placeholder="2027" />
            </label>
            {failed && <p role="alert" className="text-sm text-destructive">{failed}</p>}
            <div className="flex gap-2 pt-1">
              <Button type="button" variant="outline" className="h-12" onClick={() => setDialog(null)}>Cancelar</Button>
              <Button type="submit" className="h-12 flex-1" disabled={createRoute.isPending || updateRoute.isPending}>{dialog === 'create' ? 'Crear ruta' : 'Guardar cambios'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
