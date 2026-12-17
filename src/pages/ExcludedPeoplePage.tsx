import { AdminPageHeader } from '@/components/AdminPageHeader'
import { ExcludedPeopleManager } from '@/features/people'

export function ExcludedPeoplePage() {
  return (
    <div className="space-y-4">
      <AdminPageHeader title="Personas dadas de baja" description="Quien se da de baja deja de verse en toda la app. Aquí se registra la baja con su fecha y motivo, y se puede reactivar." />
      <ExcludedPeopleManager />
    </div>
  )
}
