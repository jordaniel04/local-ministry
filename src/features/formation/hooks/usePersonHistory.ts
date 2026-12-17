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

export type PersonValidation = {
  id: string
  observed_at: string | null
  validation_score: string | null
  validation_result: 'validated' | 'reinforcement' | 'accompaniment' | null
  validation_date: string | null
  validation_notes: string | null
  certificate_delivered_on: string | null
  next_destination: 'discipling' | 'consolidating' | 'other' | null
  formation_modules: { name: string } | null
}

// Validaciones de conocimientos (examen de alineación) de una persona.
export function usePersonValidations(personId: string) {
  return useQuery({
    queryKey: ['person-validations', personId],
    enabled: Boolean(personId),
    queryFn: async (): Promise<PersonValidation[]> => {
      const { data, error } = await db
        .from('formation_module_progress')
        .select('id,observed_at,validation_score,validation_result,validation_date,validation_notes,certificate_delivered_on,next_destination,formation_modules(name),formation_enrollments!inner(person_id)')
        .eq('formation_enrollments.person_id', personId)
        .not('validation_result', 'is', null)
        .order('validation_date', { ascending: false, nullsFirst: false })
      if (error) throw error
      return data ?? []
    },
  })
}
