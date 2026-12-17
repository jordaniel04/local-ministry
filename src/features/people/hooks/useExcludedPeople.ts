import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

// Dar de baja oculta a la persona (y todo lo que hizo) en la app entera: cambian muchas listas a la vez.
function useRefreshEverything() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries()
}

export function useExcludedPeople() {
  return useQuery({
    queryKey: ['people-excluded'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('list_excluded_people')
      if (error) throw error
      return data
    },
  })
}

export function useExcludePerson() {
  const refresh = useRefreshEverything()
  return useMutation({
    mutationFn: async (input: { personId: string; excludedOn: string; reason: string }) => {
      const { error } = await supabase.rpc('exclude_person', {
        p_person_id: input.personId,
        p_excluded_on: input.excludedOn,
        p_reason: input.reason,
      })
      if (error) throw error
    },
    onSuccess: refresh,
  })
}

export function useReinstatePerson() {
  const refresh = useRefreshEverything()
  return useMutation({
    mutationFn: async (personId: string) => {
      const { error } = await supabase.rpc('reinstate_person', { p_person_id: personId })
      if (error) throw error
    },
    onSuccess: refresh,
  })
}
