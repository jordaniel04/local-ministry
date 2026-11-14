import { Check, Clock, FileText, X, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ATTENDANCE_STATUS_LABELS, type AttendanceStatus } from '../types'

type Props = {
  value: AttendanceStatus | null
  onChange: (status: AttendanceStatus) => void
  disabled?: boolean
  // Nombre de la persona, para que cada botón tenga un nombre accesible completo.
  personName: string
}

const STATUSES: { status: AttendanceStatus; icon: LucideIcon; selected: string }[] = [
  { status: 'present', icon: Check, selected: 'border-primary bg-primary text-primary-foreground' },
  { status: 'absent', icon: X, selected: 'border-destructive bg-destructive/10 text-destructive' },
  { status: 'justified', icon: FileText, selected: 'border-ring bg-accent text-accent-foreground' },
  { status: 'late', icon: Clock, selected: 'border-gold bg-gold/15 text-warning-foreground' },
]

export function AttendanceStatusButtons({ value, onChange, disabled, personName }: Props) {
  return (
    <div role="group" aria-label={`Asistencia de ${personName}`} className="grid grid-cols-4 gap-1.5 md:flex md:shrink-0">
      {STATUSES.map(({ status, icon: Icon, selected }) => {
        const active = value === status
        return (
          <button
            key={status}
            type="button"
            aria-pressed={active}
            disabled={disabled}
            onClick={() => onChange(status)}
            className={cn(
              'flex h-13 flex-col items-center justify-center gap-0.5 rounded-[10px] border-[1.5px] text-xs transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60',
              'md:h-11 md:flex-row md:gap-1.5 md:px-3.5 md:text-[13px]',
              active ? cn(selected, 'font-semibold') : 'border-input bg-background font-medium text-muted-foreground hover:bg-muted'
            )}
          >
            <Icon className="size-4.5 md:size-4" aria-hidden="true" />
            {ATTENDANCE_STATUS_LABELS[status]}
          </button>
        )
      })}
    </div>
  )
}
