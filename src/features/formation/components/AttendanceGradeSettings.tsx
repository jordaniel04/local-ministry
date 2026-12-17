import { useState } from 'react'
import { useActiveStudyCycle, useStudyCycleModules } from '../hooks/useStudyCycles'
import { useAssessmentComponents, useAssessmentPlans } from '../hooks/useAssessment'
import { ModuleAttendanceGrade } from './ModuleAttendanceGrade'

// Configura qué cultos cuentan para la nota de asistencia de cada manual del ciclo en curso.
export function AttendanceGradeSettings() {
  const { data: plans = [] } = useAssessmentPlans()
  const { data: activeCycle } = useActiveStudyCycle()
  const { data: cycleModules = [] } = useStudyCycleModules(activeCycle?.id ?? null)
  const cycleModuleIds = new Set(cycleModules.map((entry: { module_id: string }) => entry.module_id))
  const cyclePlans = plans.filter((plan) => plan.is_active && cycleModuleIds.has(plan.module_id))

  const [planId, setPlanId] = useState('')
  const selectedPlan = cyclePlans.find((plan) => plan.id === planId) ?? cyclePlans[0] ?? null
  const { data: components = [], isPending } = useAssessmentComponents(selectedPlan?.id ?? '')
  const hasAttendance = components.some((component) => component.component_key === 'attendance' && component.is_active)

  if (!activeCycle) return <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No hay un ciclo de estudio en curso.</p>
  if (cyclePlans.length === 0) return <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">Los manuales del ciclo aún no tienen plan de notas activo.</p>

  return (
    <div className="space-y-4">
      <label className="flex max-w-md flex-col gap-1 text-sm">
        <span className="font-medium">Manual</span>
        <select value={selectedPlan?.id ?? ''} onChange={(event) => setPlanId(event.target.value)}
          className="h-11 rounded-lg border border-input bg-background px-3">
          {cyclePlans.map((plan) => <option key={plan.id} value={plan.id}>{plan.formation_modules?.name ?? plan.name}</option>)}
        </select>
      </label>

      {isPending ? <p className="text-sm text-muted-foreground">Cargando componentes del plan…</p>
        : !hasAttendance ? <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">Este manual no tiene un componente de asistencia activo en su plan de notas.</p>
        : selectedPlan && (
          <ModuleAttendanceGrade key={`${activeCycle.id}:${selectedPlan.module_id}`} cycleId={activeCycle.id} moduleId={selectedPlan.module_id} />
        )}
    </div>
  )
}
