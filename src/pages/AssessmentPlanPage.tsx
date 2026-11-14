import { AdminPageHeader } from '@/components/AdminPageHeader'
import { AssessmentPlanManager } from '@/features/formation'

export function AssessmentPlanPage() {
  return (
    <div className="space-y-4">
      <AdminPageHeader title="Plan de notas" description="Escala, componentes y ponderaciones para cada manual." />
      <AssessmentPlanManager />
    </div>
  )
}
