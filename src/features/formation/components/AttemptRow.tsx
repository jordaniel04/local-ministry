import { useState } from 'react'
import { MoreVertical } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { ModuleEnrollment } from '../hooks/useEnrollment'

export type EnrollmentType = 'standard' | 'repeat' | 'reinforcement'

export const ENROLLMENT_TYPE_LABELS: Record<EnrollmentType, string> = {
  standard: 'Primera vez',
  repeat: 'Repetición',
  reinforcement: 'Refuerzo',
}

type Props = {
  attempt: ModuleEnrollment
  // Solo las participaciones en curso se pueden editar o retirar.
  editable: boolean
  editing: boolean
  editingType: EnrollmentType
  onEditingTypeChange: (type: EnrollmentType) => void
  onStartEdit: () => void
  onSaveType: () => void
  onCancelEdit: () => void
  onWithdraw: () => void
}

export function AttemptRow({ attempt, editable, editing, editingType, onEditingTypeChange, onStartEdit, onSaveType, onCancelEdit, onWithdraw }: Props) {
  const [menuOpen, setMenuOpen] = useState(false)
  const person = attempt.formation_enrollments?.people
  const name = `${person?.last_name ?? ''}, ${person?.first_name ?? ''}`
  const detail = attempt.status === 'completed'
    ? (attempt.completed_at ? `Terminado el ${attempt.completed_at}` : 'Módulo terminado')
    : ENROLLMENT_TYPE_LABELS[attempt.enrollment_type as EnrollmentType] ?? attempt.enrollment_type

  return (
    <li className="px-4 py-2">
      <div className="flex min-h-14 items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold">{name}</p>
          <p className="text-sm text-muted-foreground">{detail}</p>
        </div>
        {editable && !editing && (
          <div className="relative">
            <Button variant="ghost" size="icon" aria-label={`Acciones de ${name}`} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
              <MoreVertical />
            </Button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} aria-hidden="true" />
                <div className="absolute right-0 top-full z-20 mt-1 w-48 rounded-lg border bg-popover p-1 shadow-md">
                  <button type="button" onClick={() => { setMenuOpen(false); onStartEdit() }} className="flex min-h-11 w-full items-center rounded-md px-3 text-left text-sm hover:bg-muted">Cambiar tipo</button>
                  <button type="button" onClick={() => { setMenuOpen(false); onWithdraw() }} className="flex min-h-11 w-full items-center rounded-md px-3 text-left text-sm text-destructive hover:bg-destructive/10">Retirar del manual</button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
      {editing && (
        <div className="flex flex-wrap items-center gap-2 pb-2">
          <select
            aria-label={`Tipo de participación de ${name}`}
            value={editingType}
            onChange={(event) => onEditingTypeChange(event.target.value as EnrollmentType)}
            className="h-11 rounded-lg border border-input bg-background px-3 text-sm"
          >
            {(Object.keys(ENROLLMENT_TYPE_LABELS) as EnrollmentType[]).map((value) => <option key={value} value={value}>{ENROLLMENT_TYPE_LABELS[value]}</option>)}
          </select>
          <Button type="button" onClick={onSaveType}>Guardar</Button>
          <Button type="button" variant="ghost" onClick={onCancelEdit}>Cancelar</Button>
        </div>
      )}
    </li>
  )
}
