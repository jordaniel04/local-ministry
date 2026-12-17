import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

export type AttendancePeriod = {
  starts_on: string
  ends_on: string
  sessions: Record<string, 'teaching' | 'required'>
}

export type AttendanceGradePreview = {
  scale: number
  weight: number
  session_count: number
  rows: {
    enrollment_id: string
    credited: number
    missing: number
    grade: number | null
    contribution: number | null
  }[]
}

type SavedAttendanceGrade = AttendancePeriod & { result: AttendanceGradePreview; revision: string }

const attendanceKey = (cycleId: string, moduleId: string) => ['module-attendance-grade', cycleId, moduleId]

export function useModuleAttendanceGrade(cycleId: string, moduleId: string) {
  return useQuery({
    queryKey: attendanceKey(cycleId, moduleId),
    enabled: Boolean(cycleId && moduleId),
    queryFn: async () => {
      const { data, error } = await supabase.from('formation_module_attendance_grades')
        .select('starts_on,ends_on,sessions,result,revision')
        .eq('study_cycle_id', cycleId).eq('module_id', moduleId).maybeSingle()
      if (error) throw error
      return data as SavedAttendanceGrade | null
    },
  })
}

// La tabla de notas usa el cálculo en vivo con el período guardado: así la asistencia
// registrada después se refleja sin tener que volver a guardar el período.
export function useLiveAttendanceGrade(cycleId: string, moduleId: string) {
  const saved = useModuleAttendanceGrade(cycleId, moduleId)
  const period = saved.data
  return useQuery({
    queryKey: ['module-attendance-live', cycleId, moduleId, period?.revision],
    enabled: Boolean(period),
    queryFn: async () => {
      if (!period) return null
      const { data, error } = await supabase.rpc('preview_module_attendance_grade', {
        p_study_cycle_id: cycleId,
        p_module_id: moduleId,
        p_starts_on: period.starts_on,
        p_ends_on: period.ends_on,
        p_sessions: period.sessions,
      })
      if (error) throw error
      return data as AttendanceGradePreview
    },
  })
}

export function useAttendanceGradeSessions(startsOn: string, endsOn: string) {
  return useQuery({
    queryKey: ['class-sessions', startsOn, endsOn],
    enabled: Boolean(startsOn && endsOn && startsOn <= endsOn),
    queryFn: async () => {
      const { data, error } = await supabase.from('class_sessions')
        .select('id,title,session_date')
        .gte('session_date', startsOn).lte('session_date', endsOn)
        .order('session_date').order('id')
      if (error) throw error
      return data
    },
  })
}

function periodArgs(cycleId: string, moduleId: string, period: AttendancePeriod) {
  return {
    p_study_cycle_id: cycleId,
    p_module_id: moduleId,
    p_starts_on: period.starts_on,
    p_ends_on: period.ends_on,
    p_sessions: period.sessions,
  }
}

export function usePreviewAttendanceGrade(cycleId: string, moduleId: string) {
  return useMutation({
    mutationFn: async (period: AttendancePeriod) => {
      const { data, error } = await supabase.rpc('preview_module_attendance_grade', periodArgs(cycleId, moduleId, period))
      if (error) throw error
      return data as AttendanceGradePreview
    },
  })
}

export function useSaveAttendanceGrade(cycleId: string, moduleId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ period, preview, revision }: { period: AttendancePeriod; preview: AttendanceGradePreview; revision?: string }) => {
      const { data, error } = await supabase.rpc('save_module_attendance_grade', {
        ...periodArgs(cycleId, moduleId, period),
        p_preview: preview,
        p_revision: revision,
      })
      if (error) throw error
      return data as SavedAttendanceGrade
    },
    onSuccess: (data) => queryClient.setQueryData(attendanceKey(cycleId, moduleId), data),
  })
}
