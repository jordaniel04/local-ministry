import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

const db = supabase as any

export type PersonModuleHistory = {
  id: string
  study_cycle_id: string | null
  status: 'in_progress' | 'completed' | 'paused' | 'withdrawn'
  enrollment_type: 'standard' | 'repeat' | 'reinforcement' | 'historical'
  enrolled_at: string
  completed_at: string | null
  final_grade: string | null
  final_result: 'approved' | 'reinforcement' | null
  formation_modules: { name: string } | null
}

// Historial de manuales cursados por una persona, del más reciente al más antiguo.
export function usePersonModuleHistory(personId: string) {
  return useQuery({
    queryKey: ['person-module-history', personId],
    enabled: Boolean(personId),
    queryFn: async (): Promise<PersonModuleHistory[]> => {
      const { data, error } = await db
        .from('formation_module_enrollments')
        .select('id,study_cycle_id,status,enrollment_type,enrolled_at,completed_at,final_grade,final_result,formation_modules(name),formation_enrollments!inner(person_id)')
        .eq('formation_enrollments.person_id', personId)
        .order('enrolled_at', { ascending: false })
      if (error) throw error
      return data ?? []
    },
  })
}
