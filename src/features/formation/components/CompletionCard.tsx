import { Award } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { type HistoricalCompletion, type NextDestination, useUpdateValidationFollowUp } from '../hooks/useEnrollment'
import { DESTINATION_LABELS, formatShortDate, VALIDATION_RESULT_LABELS } from '../validationLabels'

type Props = { completion: HistoricalCompletion }

// Una formación previa con su validación; si quedó validado, también se controla el certificado y el destino.
export function CompletionCard({ completion }: Props) {
  const followUp = useUpdateValidationFollowUp()
  const person = completion.formation_enrollments?.people
  const validated = completion.validation_result === 'validated'
  const delivered = completion.certificate_delivered_on

  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="font-medium">{person?.last_name}, {person?.first_name}</p>
      <p className="mt-1 text-sm text-primary">{completion.formation_modules?.name} · Culminado</p>
      <p className="mt-1 text-xs text-muted-foreground">
        {completion.observed_at ?? 'Fecha no registrada'}{completion.historical_grade ? ` · Nota anterior: ${completion.historical_grade}` : ''}
      </p>
      {completion.validation_result && (
        <div className="mt-3 rounded-lg bg-muted/60 p-2.5 text-xs">
          <p className="font-medium">Validación actual: {VALIDATION_RESULT_LABELS[completion.validation_result]}</p>
          <p className="mt-1 text-muted-foreground">
            {completion.validation_date ?? 'Sin fecha'}{completion.validation_score ? ` · Nota: ${completion.validation_score}` : ''}
          </p>
          {completion.validation_notes && <p className="mt-1 text-muted-foreground">{completion.validation_notes}</p>}
        </div>
      )}
      {completion.notes && <p className="mt-2 text-xs text-muted-foreground">{completion.notes}</p>}

      {validated && (
        <div className="mt-3 space-y-3 border-t pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-sm">
              <Award className={delivered ? 'size-4 text-primary' : 'size-4 text-warning-foreground'} aria-hidden="true" />
              {delivered ? `Certificado entregado el ${formatShortDate(delivered)}` : 'Certificado pendiente de entrega'}
            </p>
            <Button type="button" variant="outline" className="h-11" disabled={followUp.isPending}
              onClick={() => followUp.mutate({ id: completion.id, certificate_delivered_on: delivered ? null : new Date().toLocaleDateString('en-CA') })}>
              {delivered ? 'Deshacer' : 'Marcar entregado'}
            </Button>
          </div>
          <label className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>Destino</span>
            <select value={completion.next_destination ?? ''} disabled={followUp.isPending}
              onChange={(event) => followUp.mutate({ id: completion.id, next_destination: (event.target.value || null) as NextDestination | null })}
              className="h-11 min-w-40 rounded-lg border border-input bg-background px-3 text-sm">
              <option value="">Sin definir</option>
              {(Object.keys(DESTINATION_LABELS) as NextDestination[]).map((key) => <option key={key} value={key}>{DESTINATION_LABELS[key]}</option>)}
            </select>
          </label>
          {followUp.isError && <p role="alert" className="text-sm text-destructive">No se pudo guardar el cambio.</p>}
        </div>
      )}
    </div>
  )
}
