import { useState } from 'react'
import { BookPlus, ChevronDown, ChevronUp, Loader2, Plus } from 'lucide-react'
import { RowMenu } from '@/components/RowMenu'
import { Button } from '@/components/ui/button'
import { useConfirm } from '@/components/useConfirm'
import { cn } from '@/lib/utils'
import { useModules, useDeleteLesson, useAddMissingOfficialModules } from '../hooks/useFormation'
import { useRemoveRouteModule, useRouteModules } from '../hooks/useRoutes'
import type { FormationRoute } from '../hooks/useRoutes'
import { ModuleForm } from './ModuleForm'
import { LessonForm } from './LessonForm'
import type { FormationModule, FormationLesson, ModuleWithLessons } from '../types'
import { matchesOfficialModule, OFFICIAL_ROUTE_MODULES } from '../officialRoute'

export function CurriculumManager({ route }: { route: FormationRoute }) {
  const { data: modules, isLoading, error } = useModules()
  const { data: routeModules = [], isLoading: routeModulesLoading, error: routeModulesError } = useRouteModules(route.id)
  const visibleModules = routeModules
    .map((entry) => modules?.find((module) => module.id === entry.module_id))
    .filter((module): module is ModuleWithLessons => Boolean(module))
  const removeModule = useRemoveRouteModule()
  const deleteLesson = useDeleteLesson()
  const confirm = useConfirm()
  const addOfficialModules = useAddMissingOfficialModules()

  const [moduleFormOpen, setModuleFormOpen] = useState(false)
  const [editingModule, setEditingModule] = useState<FormationModule | undefined>()
  const [lessonFormOpen, setLessonFormOpen] = useState(false)
  const [lessonFormModule, setLessonFormModule] = useState<ModuleWithLessons | undefined>()
  const [editingLesson, setEditingLesson] = useState<FormationLesson | undefined>()
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [syncMessage, setSyncMessage] = useState('')
  const [moduleMessage, setModuleMessage] = useState('')

  if (error) return <p role="alert" className="text-sm text-destructive">Error al cargar los manuales.</p>

  function openNewLesson(module: ModuleWithLessons) {
    setLessonFormModule(module)
    setEditingLesson(undefined)
    setLessonFormOpen(true)
  }

  function openEditLesson(module: ModuleWithLessons, lesson: FormationLesson) {
    setLessonFormModule(module)
    setEditingLesson(lesson)
    setLessonFormOpen(true)
  }

  async function handleDeleteModule(module: ModuleWithLessons) {
    if (!(await confirm({ title: `¿Retirar "${module.name}" de esta ruta?`, description: 'Sus lecciones se conservarán.', confirmLabel: 'Retirar' }))) return
    setModuleMessage('')
    try {
      await removeModule.mutateAsync({ routeId: route.id, moduleId: module.id })
      if (expandedId === module.id) setExpandedId(null)
    } catch {
      setModuleMessage('No se puede retirar un manual que ya forma parte de un ciclo de esta ruta.')
    }
  }

  async function handleDeleteLesson(lesson: FormationLesson) {
    if (!(await confirm({ title: `¿Eliminar la lección "${lesson.title}"?` }))) return
    await deleteLesson.mutateAsync(lesson.id)
  }

  async function handleAddOfficialModules() {
    setSyncMessage('')
    try {
      const created = await addOfficialModules.mutateAsync({ existingModules: modules ?? [], routeId: route.id })
      setSyncMessage(created.length > 0 ? `Se agregaron ${created.length} módulos oficiales.` : 'La ruta oficial ya tiene todos sus módulos.')
    } catch {
      setSyncMessage('No se pudieron agregar los módulos. Revisa tu conexión y permisos.')
    }
  }

  const missingOfficialModules = OFFICIAL_ROUTE_MODULES.filter((official) =>
    !(modules ?? []).some((module) => matchesOfficialModule(module.name, official)),
  )
  const isOfficialRoute = route.key === 'local-miramar'

  return (
    <>
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Manuales</h2>
          <Button type="button" variant="ghost" className="font-semibold text-primary" onClick={() => { setEditingModule(undefined); setModuleFormOpen(true) }}>
            <Plus className="size-4" aria-hidden="true" /> Nuevo manual
          </Button>
        </div>

        {moduleMessage && <p role="alert" className="text-sm text-destructive">{moduleMessage}</p>}

        {isLoading || routeModulesLoading ? (
          <div className="h-40 animate-pulse rounded-2xl bg-muted" />
        ) : routeModulesError ? (
          <p role="alert" className="text-sm text-destructive">No se pudieron cargar los manuales de esta ruta.</p>
        ) : visibleModules.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">No hay manuales definidos. Crea el primero para empezar.</p>
        ) : (
          <ul className="overflow-hidden rounded-2xl border">
            {visibleModules.map((module) => {
              const isOpen = expandedId === module.id
              return (
                <li key={module.id} className={cn('border-b last:border-b-0', isOpen && 'bg-secondary')}>
                  <div className="flex min-h-16 items-center gap-1 py-2 pl-3.5 pr-1.5">
                    <button type="button" aria-expanded={isOpen} onClick={() => setExpandedId(isOpen ? null : module.id)} className="flex min-h-12 min-w-0 flex-1 items-center gap-2 text-left">
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{module.name}</span>
                        <span className="block text-sm text-muted-foreground">{module.formation_lessons.length} {module.formation_lessons.length === 1 ? 'lección' : 'lecciones'}</span>
                      </span>
                      {isOpen ? <ChevronUp className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" /> : <ChevronDown className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />}
                    </button>
                    <RowMenu
                      label={`Más acciones de ${module.name}`}
                      items={[
                        { label: 'Editar manual', onSelect: () => { setEditingModule(module); setModuleFormOpen(true) } },
                        { label: 'Retirar de la ruta', destructive: true, disabled: removeModule.isPending, onSelect: () => void handleDeleteModule(module) },
                      ]}
                    />
                  </div>

                  {isOpen && (
                    <div className="bg-background">
                      {module.formation_lessons.length === 0 ? (
                        <p className="border-t px-4 py-3 text-sm italic text-muted-foreground">Sin lecciones aún.</p>
                      ) : (
                        <ol>
                          {module.formation_lessons.map((lesson, index) => (
                            <li key={lesson.id} className="flex min-h-11 items-center gap-2.5 border-t py-1 pl-4 pr-1.5">
                              <span className="w-6 shrink-0 text-sm text-muted-foreground">{index + 1}.</span>
                              <span className="min-w-0 flex-1">{lesson.title}</span>
                              <RowMenu
                                label={`Más acciones de la lección ${lesson.title}`}
                                items={[
                                  { label: 'Editar lección', onSelect: () => openEditLesson(module, lesson) },
                                  { label: 'Eliminar lección', destructive: true, disabled: deleteLesson.isPending, onSelect: () => void handleDeleteLesson(lesson) },
                                ]}
                              />
                            </li>
                          ))}
                        </ol>
                      )}
                      <div className="border-t px-3.5 pb-3 pt-2">
                        <Button type="button" variant="outline" className="h-11 w-full border-dashed border-primary font-semibold text-primary" onClick={() => openNewLesson(module)}>
                          <Plus className="size-4" aria-hidden="true" /> Añadir lección
                        </Button>
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        {isOfficialRoute && (
          <div className="space-y-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleAddOfficialModules()}
              disabled={addOfficialModules.isPending || missingOfficialModules.length === 0}
              className="h-12 w-full border-primary font-semibold text-primary md:w-auto"
            >
              {addOfficialModules.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <BookPlus className="size-4" aria-hidden="true" />}
              {missingOfficialModules.length > 0 ? `Agregar ${missingOfficialModules.length} manuales oficiales faltantes` : 'Ruta oficial completa'}
            </Button>
            {syncMessage && <p role="status" className="text-xs text-muted-foreground">{syncMessage}</p>}
          </div>
        )}
      </section>

      <ModuleForm
        open={moduleFormOpen}
        onClose={() => { setModuleFormOpen(false); setEditingModule(undefined) }}
        module={editingModule}
        nextOrderIndex={(modules ?? []).length}
        routeId={route.id}
        nextRouteOrderIndex={Math.max(-1, ...routeModules.map((entry) => entry.order_index)) + 1}
      />

      {lessonFormModule && (
        <LessonForm
          open={lessonFormOpen}
          onClose={() => { setLessonFormOpen(false); setEditingLesson(undefined) }}
          moduleId={lessonFormModule.id}
          moduleName={lessonFormModule.name}
          lesson={editingLesson}
          nextOrderIndex={lessonFormModule.formation_lessons.length}
        />
      )}
    </>
  )
}
