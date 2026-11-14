import { cn } from '@/lib/utils'
import type { PersonType } from '../types'
import { PERSON_TYPE_LABELS } from '../types'

type Props = {
  type: PersonType
  className?: string
}

// El tipo se distingue por su texto; el color queda reservado para el estado.
export function PersonBadge({ type, className }: Props) {
  return (
    <span className={cn('inline-flex items-center rounded-full border bg-background px-2.5 py-1 text-xs font-semibold text-secondary-foreground', className)}>
      {PERSON_TYPE_LABELS[type]}
    </span>
  )
}
