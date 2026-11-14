import { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp, Clock, Check, Plus } from 'lucide-react'
import { ChipPicker } from '@/components/ChipPicker'
import { RowMenu } from '@/components/RowMenu'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useConfirm } from '@/components/useConfirm'
import { useModules } from '../hooks/useFormation'
import {
  useAddAssessmentComponent,
  useAssessmentComponents,
  useAssessmentPlans,
  useCreateAssessmentPlan,
  useDeleteAssessmentComponent,
  useUpdateAssessmentComponent,
  useReorderAssessmentComponents,
  useUpdateAssessmentPlan,
} from '../hooks/useAssessment'

const COMPONENT_OPTIONS = [
  ['attendance', 'Asistencia'],
  ['participation', 'Participación en clase'],
  ['practice', 'Práctica'],
  ['exposition_group', 'Exposición grupal'],
  ['final_exam', 'Evaluación final'],
  ['recovery', 'Recuperación'],
  ['custom', 'Otro componente'],
] as const

type RecoveryRule = 'manual' | 'replace_final' | 'replace_lowest' | 'average'

const RECOVERY_LABELS: Record<RecoveryRule, string> = {
  manual: 'Decisión manual',
  replace_final: 'Reemplaza evaluación final',
  replace_lowest: 'Reemplaza nota más baja',
  average: 'Se promedia con la nota anterior',
}

type Dialog = 'create-plan' | 'edit-plan' | 'add-component' | 'edit-component' | null

const selectClass = 'mt-1.5 h-12 w-full rounded-lg border border-input bg-background px-3 text-base font-normal'

export function AssessmentPlanManager() {
  const { data: modules } = useModules()
  const { data: plans, isLoading, error } = useAssessmentPlans()
  const createPlan = useCreateAssessmentPlan()
  const addComponent = useAddAssessmentComponent()
  const deleteComponent = useDeleteAssessmentComponent()
  const updateComponent = useUpdateAssessmentComponent()
  const reorderComponents = useReorderAssessmentComponents()
  const updatePlan = useUpdateAssessmentPlan()
  const confirm = useConfirm()

  const [selectedPlanId, setSelectedPlanId] = useState('')
  const [dialog, setDialog] = useState<Dialog>(null)
  const [dialogError, setDialogError] = useState('')
  const [message, setMessage] = useState('')
  // Campos compartidos por los diálogos de plan.
  const [moduleId, setModuleId] = useState('')
  const [scaleMax, setScaleMax] = useState('')
  const [passingScore, setPassingScore] = useState('')
  const [recoveryRule, setRecoveryRule] = useState<RecoveryRule>('manual')
  // Campos de los diálogos de componente.
  const [componentKey, setComponentKey] = useState<(typeof COMPONENT_OPTIONS)[number][0]>('attendance')
  const [componentName, setComponentName] = useState('Asistencia')
  const [weight, setWeight] = useState('')
  const [editingComponent, setEditingComponent] = useState<{ id: string; plan_id: string; weight: number } | null>(null)

  const activeModules = (modules ?? []).filter((module) => module.is_active)
  const selectedPlan = (plans ?? []).find((plan) => plan.id === selectedPlanId) ?? (plans ?? [])[0] ?? null
  const planId = selectedPlan?.id ?? ''
  const { data: components } = useAssessmentComponents(planId)
  const totalWeight = (components ?? []).reduce((total, component) => total + Number(component.weight), 0)
  const usedComponentKeys = new Set((components ?? []).map((component) => component.component_key))
  const availableModules = activeModules.filter((module) => !(plans ?? []).some((plan) => plan.module_id === module.id))
  const remainingWeight = Math.max(0, 100 - totalWeight)
  const isPlanReady = Math.abs(totalWeight - 100) < 0.001
  const selectedModuleName = useMemo(() => activeModules.find((module) => module.id === moduleId)?.name ?? '', [activeModules, moduleId])

  function closeDialog() {
    setDialog(null)
    setDialogError('')
  }

  function openCreatePlan() {
    setModuleId('')
    setScaleMax('')
    setPassingScore('')
    setRecoveryRule('manual')
    setDialogError('')
    setDialog('create-plan')
  }

  function openEditPlan() {
    if (!selectedPlan) return
    setScaleMax(String(selectedPlan.scale_max))
    setPassingScore(String(selectedPlan.passing_score))
    setRecoveryRule(selectedPlan.recovery_rule)
    setDialogError('')
    setDialog('edit-plan')
  }

  function openAddComponent() {
    setComponentKey('attendance')
    setComponentName('Asistencia')
    setWeight('')
    setDialogError('')
    setDialog('add-component')
  }

  function openEditComponent(component: { id: string; plan_id: string; name: string; weight: number }) {
    setEditingComponent({ id: component.id, plan_id: component.plan_id, weight: Number(component.weight) })
    setComponentName(component.name)
    setWeight(String(component.weight))
    setDialogError('')
    setDialog('edit-component')
  }

  function updateComponentKey(value: (typeof COMPONENT_OPTIONS)[number][0]) {
    setComponentKey(value)
    const found = COMPONENT_OPTIONS.find(([key]) => key === value)
    setComponentName(value === 'custom' ? '' : found?.[1] ?? '')
  }

  function scaleIsValid() {
    const max = Number(scaleMax)
    const passing = Number(passingScore)
    return Number.isFinite(max) && Number.isFinite(passing) && max > 0 && passing >= 0 && passing <= max
  }

  async function handleCreatePlan(event: React.FormEvent) {
    event.preventDefault()
    if (!moduleId || !scaleIsValid()) {
      setDialogError('Revisa la escala y la nota mínima de aprobación.')
      return
    }
    try {
      const plan = await createPlan.mutateAsync({
        module_id: moduleId,
        name: `Plan de notas · ${selectedModuleName}`,
        scale_max: Number(scaleMax),
        passing_score: Number(passingScore),
        recovery_rule: recoveryRule,
      })
      setSelectedPlanId(plan.id)
      setMessage('Plan creado. Ahora agrega los componentes y sus ponderaciones.')
      closeDialog()
    } catch {
      setDialogError('No se pudo crear el plan. Puede que el manual ya tenga uno.')
    }
  }

  async function handleUpdatePlan(event: React.FormEvent) {
    event.preventDefault()
    if (!selectedPlan) return
    if (!scaleIsValid()) {
      setDialogError('Revisa la escala y la nota mínima de aprobación.')
      return
    }
    try {
      await updatePlan.mutateAsync({ id: selectedPlan.id, scale_max: Number(scaleMax), passing_score: Number(passingScore), recovery_rule: recoveryRule })
      setMessage('Criterios del plan actualizados.')
      closeDialog()
    } catch {
      setDialogError('No se pudieron actualizar los criterios del plan.')
    }
  }

  async function handleAddComponent(event: React.FormEvent) {
    event.preventDefault()
    if (!selectedPlan || !componentName.trim()) return
    const numericWeight = Number(weight)
    if (!Number.isFinite(numericWeight) || numericWeight <= 0 || numericWeight > remainingWeight) {
      setDialogError(`La ponderación debe ser mayor que 0 y no superar ${remainingWeight} %.`)
      return
    }
    try {
      const suffix = componentName.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-')
      await addComponent.mutateAsync({
        plan_id: selectedPlan.id,
        component_key: componentKey === 'custom' ? `custom-${suffix}` : componentKey,
        name: componentName.trim(),
        weight: numericWeight,
        order_index: (components ?? []).length + 1,
      })
      setMessage('Componente agregado.')
      closeDialog()
    } catch {
      setDialogError('No se pudo agregar el componente.')
    }
  }

  async function handleSaveComponent(event: React.FormEvent) {
    event.preventDefault()
    if (!editingComponent) return
    const nextWeight = Number(weight)
    const otherWeight = totalWeight - editingComponent.weight
    if (!componentName.trim() || !Number.isFinite(nextWeight) || nextWeight <= 0 || otherWeight + nextWeight > 100.001) {
      setDialogError(`El peso debe ser mayor que 0 y la suma total no puede superar 100 %. Disponible: ${Math.max(0, 100 - otherWeight)} %.`)
      return
    }
    try {
      await updateComponent.mutateAsync({ id: editingComponent.id, plan_id: editingComponent.plan_id, name: componentName.trim(), weight: nextWeight })
      setMessage('Componente actualizado.')
      closeDialog()
    } catch {
      setDialogError('No se pudo actualizar el componente.')
    }
  }

  async function handleDeleteComponent(component: { id: string; name: string }) {
    if (!selectedPlan) return
    if (!(await confirm({ title: `¿Eliminar el componente "${component.name}"?` }))) return
    deleteComponent.mutate({ id: component.id, planId: selectedPlan.id })
  }

  async function moveComponent(index: number, direction: -1 | 1) {
    if (!selectedPlan || !(components ?? []).length) return
    const nextIndex = index + direction
    if (nextIndex < 0 || nextIndex >= (components ?? []).length) return
    const next = [...(components ?? [])]
    ;[next[index], next[nextIndex]] = [next[nextIndex], next[index]]
    try {
      await reorderComponents.mutateAsync({ planId: selectedPlan.id, componentIds: next.map((component) => component.id) })
      setMessage('Orden de columnas actualizado.')
    } catch {
      setMessage('No se pudo actualizar el orden de las columnas.')
    }
  }

  const scaleFields = (
    <>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-semibold">Escala máxima
          <Input className="mt-1.5 h-12 font-normal" type="number" inputMode="decimal" min="1" step="0.01" value={scaleMax} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setScaleMax(event.target.value)} placeholder="Ej.: 20" required />
        </label>
        <label className="block text-sm font-semibold">Nota mínima
          <Input className="mt-1.5 h-12 font-normal" type="number" inputMode="decimal" min="0" step="0.01" value={passingScore} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setPassingScore(event.target.value)} placeholder="Ej.: 11" required />
        </label>
      </div>
      <label className="block text-sm font-semibold">Regla de recuperación
        <select value={recoveryRule} onChange={(event) => setRecoveryRule(event.target.value as RecoveryRule)} className={selectClass}>
          {(Object.keys(RECOVERY_LABELS) as RecoveryRule[]).map((value) => <option key={value} value={value}>{RECOVERY_LABELS[value]}</option>)}
        </select>
      </label>
    </>
  )

  const dialogFooter = (submitLabel: string, pending: boolean, disabled = false) => (
    <>
      {dialogError && <p role="alert" className="text-sm text-destructive">{dialogError}</p>}
      <div className="flex gap-2 pt-1">
        <Button type="button" variant="outline" className="h-12" onClick={closeDialog}>Cancelar</Button>
        <Button type="submit" className="h-12 flex-1" disabled={pending || disabled}>{submitLabel}</Button>
      </div>
    </>
  )

  return (
    <div className="space-y-4">
      <Button type="button" onClick={openCreatePlan} disabled={availableModules.length === 0} className="h-12 w-full md:ml-auto md:flex md:h-11 md:w-auto md:px-5">
        <Plus className="size-4" aria-hidden="true" /> Nuevo plan
      </Button>
      {availableModules.length === 0 && (plans ?? []).length > 0 && <p className="text-xs text-muted-foreground">Todos los manuales activos ya tienen un plan.</p>}

      {error && <p role="alert" className="text-sm text-destructive">No se pudieron cargar los planes.</p>}
      {message && <p role="status" className="rounded-lg bg-secondary px-4 py-3 text-sm">{message}</p>}

      {isLoading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-muted" />
      ) : !selectedPlan ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">Todavía no hay planes configurados. Crea el primero.</p>
      ) : (
        <>
          <ChipPicker
            label="Manual"
            items={(plans ?? []).map((plan) => ({ id: plan.id, label: plan.formation_modules?.name ?? 'Manual' }))}
            value={selectedPlan.id}
            onChange={(id) => { setSelectedPlanId(id); setMessage('') }}
          />

          <section className="flex items-start justify-between gap-3 rounded-2xl border p-4">
            <div className="min-w-0">
              <h2 className="text-xl font-bold">{selectedPlan.formation_modules?.name}</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">Escala {selectedPlan.scale_max} · aprueba desde {selectedPlan.passing_score}</p>
              <p className="text-sm text-muted-foreground">Recuperación: {RECOVERY_LABELS[selectedPlan.recovery_rule]}</p>
            </div>
            <Button type="button" variant="ghost" className="font-semibold text-primary" onClick={openEditPlan}>Editar</Button>
          </section>

          <section aria-label="Ponderación" className="rounded-2xl border p-4">
            <div className="flex items-center justify-between gap-3">
              <b>Ponderación</b>
              <span className={isPlanReady
                ? 'inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground'
                : 'inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-2.5 py-1 text-xs font-semibold text-warning-foreground'}>
                {isPlanReady ? <Check className="size-3" strokeWidth={3} aria-hidden="true" /> : <Clock className="size-3" strokeWidth={3} aria-hidden="true" />}
                {isPlanReady ? 'Completa' : `Faltan ${remainingWeight} %`}
              </span>
            </div>
            <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(totalWeight)} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full bg-primary" style={{ width: `${Math.min(100, totalWeight)}%` }} />
            </div>
            <p className="mt-1.5 text-sm text-muted-foreground">{totalWeight} % de 100 % distribuido</p>
            {!isPlanReady && <p className="mt-1 text-xs text-muted-foreground">El libro de notas se habilita cuando la ponderación llega a 100 %.</p>}
          </section>

          <section className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold">Componentes</h2>
              <Button type="button" variant="ghost" className="font-semibold text-primary" onClick={openAddComponent} disabled={remainingWeight === 0}>
                <Plus className="size-4" aria-hidden="true" /> Agregar
              </Button>
            </div>
            {(components ?? []).length === 0 ? (
              <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">Agrega los componentes que se usarán durante este manual.</p>
            ) : (
              <ul className="overflow-hidden rounded-2xl border">
                {(components ?? []).map((component, index) => (
                  <li key={component.id} className="flex min-h-16 items-center gap-0.5 border-b py-1.5 pl-3.5 pr-1 last:border-b-0">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{component.name}</p>
                      <p className="text-sm text-muted-foreground">Ponderación {component.weight} %</p>
                    </div>
                    <Button type="button" variant="ghost" size="icon" aria-label={`Subir ${component.name}`} disabled={index === 0 || reorderComponents.isPending} onClick={() => void moveComponent(index, -1)}><ChevronUp /></Button>
                    <Button type="button" variant="ghost" size="icon" aria-label={`Bajar ${component.name}`} disabled={index === (components?.length ?? 0) - 1 || reorderComponents.isPending} onClick={() => void moveComponent(index, 1)}><ChevronDown /></Button>
                    <RowMenu
                      label={`Más acciones de ${component.name}`}
                      items={[
                        { label: 'Editar componente', onSelect: () => openEditComponent(component) },
                        { label: 'Eliminar componente', destructive: true, disabled: deleteComponent.isPending, onSelect: () => void handleDeleteComponent(component) },
                      ]}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <Dialog open={dialog !== null} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-md">
          {dialog === 'create-plan' && (
            <>
              <DialogHeader><DialogTitle>Nuevo plan de notas</DialogTitle><DialogDescription>Un plan por manual: escala, aprobación y recuperación.</DialogDescription></DialogHeader>
              <form onSubmit={handleCreatePlan} className="space-y-3">
                <label className="block text-sm font-semibold">Manual
                  <select value={moduleId} onChange={(event) => setModuleId(event.target.value)} className={selectClass} required>
                    <option value="">Seleccionar manual…</option>
                    {availableModules.map((module) => <option key={module.id} value={module.id}>{module.name}</option>)}
                  </select>
                </label>
                {scaleFields}
                {dialogFooter('Crear plan', createPlan.isPending)}
              </form>
            </>
          )}
          {dialog === 'edit-plan' && (
            <>
              <DialogHeader><DialogTitle>Editar criterios</DialogTitle><DialogDescription>{selectedPlan?.formation_modules?.name}</DialogDescription></DialogHeader>
              <form onSubmit={handleUpdatePlan} className="space-y-3">
                {scaleFields}
                {dialogFooter('Guardar criterios', updatePlan.isPending)}
              </form>
            </>
          )}
          {dialog === 'add-component' && (
            <>
              <DialogHeader><DialogTitle>Agregar componente</DialogTitle><DialogDescription>Disponible: {remainingWeight} %</DialogDescription></DialogHeader>
              <form onSubmit={handleAddComponent} className="space-y-3">
                <label className="block text-sm font-semibold">Componente
                  <select value={componentKey} onChange={(event) => updateComponentKey(event.target.value as typeof componentKey)} className={selectClass}>
                    {COMPONENT_OPTIONS.map(([key, label]) => <option key={key} value={key} disabled={key !== 'custom' && usedComponentKeys.has(key)}>{label}{key !== 'custom' && usedComponentKeys.has(key) ? ' (agregado)' : ''}</option>)}
                  </select>
                </label>
                <label className="block text-sm font-semibold">Nombre
                  <Input className="mt-1.5 h-12 font-normal" value={componentName} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setComponentName(event.target.value)} required />
                </label>
                <label className="block text-sm font-semibold">Peso %
                  <Input className="mt-1.5 h-12 font-normal" type="number" inputMode="decimal" min="0.01" max={remainingWeight} step="0.01" value={weight} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setWeight(event.target.value)} required />
                </label>
                {dialogFooter('Agregar', addComponent.isPending)}
              </form>
            </>
          )}
          {dialog === 'edit-component' && (
            <>
              <DialogHeader><DialogTitle>Editar componente</DialogTitle><DialogDescription>La suma de pesos no puede superar 100 %.</DialogDescription></DialogHeader>
              <form onSubmit={handleSaveComponent} className="space-y-3">
                <label className="block text-sm font-semibold">Nombre
                  <Input className="mt-1.5 h-12 font-normal" value={componentName} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setComponentName(event.target.value)} required />
                </label>
                <label className="block text-sm font-semibold">Peso %
                  <Input className="mt-1.5 h-12 font-normal" type="number" inputMode="decimal" min="0.01" max={100} step="0.01" value={weight} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setWeight(event.target.value)} required />
                </label>
                {dialogFooter('Guardar componente', updateComponent.isPending)}
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
