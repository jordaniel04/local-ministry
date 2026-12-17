import type { NextDestination } from './hooks/useEnrollment'

export const VALIDATION_RESULT_LABELS = {
  validated: 'Validado',
  reinforcement: 'Necesita refuerzo',
  accompaniment: 'Requiere acompañamiento',
} as const

export const DESTINATION_LABELS: Record<NextDestination, string> = {
  discipling: 'Discipular',
  consolidating: 'Consolidar',
  other: 'Otro',
}

export function formatShortDate(date: string | null): string {
  if (!date) return 'sin fecha'
  return new Date(`${date}T00:00:00`).toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' })
}
