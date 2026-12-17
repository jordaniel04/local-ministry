import { AdminPageHeader } from '@/components/AdminPageHeader'
import { AttendanceGradeSettings } from '@/features/formation'

export function AttendanceGradePage() {
  return (
    <div className="space-y-4">
      <AdminPageHeader title="Asistencia en notas" description="Elige el período y los cultos que cuentan para la nota de asistencia de cada manual." />
      <AttendanceGradeSettings />
    </div>
  )
}
