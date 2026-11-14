import { Check, Clock } from 'lucide-react'
import { cn } from '@/lib/utils'

type Props = {
  status: 'active' | 'inactive' | null
  className?: string
}

const base = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold'

// El estado siempre lleva ícono y texto, nunca solo color.
export function ParticipationBadge({ status, className }: Props) {
  if (status === 'active') {
    return <span className={cn(base, 'bg-accent text-accent-foreground', className)}><Check className="size-3" strokeWidth={3} aria-hidden="true" />Activo</span>
  }
  if (status === 'inactive') {
    return <span className={cn(base, 'bg-gold/15 text-warning-foreground', className)}><Clock className="size-3" strokeWidth={3} aria-hidden="true" />Inactivo</span>
  }
  return <span className={cn(base, 'bg-muted font-medium text-muted-foreground', className)}>Sin definir</span>
}
