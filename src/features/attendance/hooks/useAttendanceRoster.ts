import { useModuleEnrollments } from '@/features/formation/hooks/useEnrollment'
import { useActiveStudyCycle } from '@/features/formation/hooks/useStudyCycles'

export type RosterPerson = { id: string; first_name: string; last_name: string }

// La asistencia se toma únicamente a quienes tienen una matrícula activa en un
// módulo en curso del ciclo activo. Quienes terminaron un módulo anterior no
// vuelven a aparecer automáticamente en el período actual.
export function useAttendanceRoster() {
  const enrollments = useModuleEnrollments()
  const cycle = useActiveStudyCycle()

  const people: RosterPerson[] = Array.from(
    new Map(
      (enrollments.data ?? [])
        .filter((item) => item.study_cycle_id === cycle.data?.id && item.status === 'in_progress' && item.formation_enrollments?.people)
        .map((item) => {
          const personId = item.formation_enrollments!.person_id
          return [personId, { ...item.formation_enrollments!.people!, id: personId }] as const
        })
    ).values()
  )

  return { people, isLoading: enrollments.isLoading || cycle.isLoading }
}
