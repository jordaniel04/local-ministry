import { AdminPageHeader } from '@/components/AdminPageHeader'
import { StudyCycleSettings } from '@/features/formation/components/StudyCycleSettings'

export function StudyCyclesPage() {
  return (
    <div className="space-y-4">
      <AdminPageHeader title="Ciclos de estudio" description="Cada ciclo usa los manuales de su ruta. Aquí defines cuáles se cursan y su estado." />
      <StudyCycleSettings />
    </div>
  )
}
