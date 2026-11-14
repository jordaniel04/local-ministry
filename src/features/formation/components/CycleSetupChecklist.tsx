import { CheckCircle2, Circle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePermissions } from '@/features/auth/permissions'
import { useAssessmentPlans } from '../hooks/useAssessment'
import { useActiveStudyCycle, useStudyCycleModules } from '../hooks/useStudyCycles'

type Step = { title: string; detail: string; done: boolean; to: string; cta: string }

type CycleModuleRow = { module_id: string }

export function CycleSetupChecklist() {
  const { isAdmin } = usePermissions()
  const cycle = useActiveStudyCycle()
  const modules = useStudyCycleModules(cycle.data?.id ?? null)
  const plans = useAssessmentPlans()

  if (cycle.isLoading) return <div className="h-24 animate-pulse rounded-2xl border bg-muted" />

  const cycleModules: CycleModuleRow[] = modules.data ?? []
  const moduleIds = new Set(cycleModules.map((row) => row.module_id))
  const modulesWithPlan = (plans.data ?? []).filter((plan) => plan.is_active && moduleIds.has(plan.module_id))
  const planModuleIds = new Set(modulesWithPlan.map((plan) => plan.module_id))
  const missingPlans = cycleModules.filter((row) => !planModuleIds.has(row.module_id)).length

  const steps: Step[] = [
    {
      title: 'Ciclo en curso y su ruta',
      detail: cycle.data ? `${cycle.data.name}${cycle.data.route_id ? '' : ' · sin ruta asignada'}` : 'No hay un ciclo en curso.',
      done: Boolean(cycle.data?.route_id),
      to: '/settings/study-cycles',
      cta: cycle.data ? 'Revisar ciclo' : 'Crear o iniciar ciclo',
    },
    {
      title: 'Manuales del ciclo',
      detail: cycleModules.length ? `${cycleModules.length} manual(es) seleccionados.` : 'Aún no se eligieron manuales.',
      done: cycleModules.length > 0,
      to: '/settings/study-cycles',
      cta: 'Elegir manuales',
    },
    {
      title: 'Plan de notas',
      detail: cycleModules.length === 0 ? 'Disponible al elegir manuales.' : missingPlans === 0 ? 'Todos los manuales tienen plan de notas.' : `Faltan planes en ${missingPlans} manual(es).`,
      done: cycleModules.length > 0 && missingPlans === 0,
      to: '/settings/assessment-plan',
      cta: 'Definir plan de notas',
    },
  ]

  const ready = steps.every((step) => step.done)
  if (ready) return null

  return (
    <section className="rounded-2xl border border-gold/40 bg-gold/10 p-5">
      <h2 className="font-semibold">Antes de matricular, completa la configuración del ciclo</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {isAdmin ? 'Son tres pasos y cada uno te lleva a su pantalla.' : 'Pídele al administrador que complete estos pasos.'}
      </p>
      <ol className="mt-4 space-y-3">
        {steps.map((step, index) => (
          <li key={step.title} className="flex items-start gap-3">
            {step.done ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" aria-label="Listo" /> : <Circle className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-label="Pendiente" />}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{index + 1}. {step.title}</p>
              <p className="text-sm text-muted-foreground">{step.detail}</p>
            </div>
            {isAdmin && !step.done && <Link to={step.to} className="shrink-0 text-sm font-medium text-primary hover:underline">{step.cta} →</Link>}
          </li>
        ))}
      </ol>
    </section>
  )
}
