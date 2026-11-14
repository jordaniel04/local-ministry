import { Check, Clock } from 'lucide-react'
import { cn } from '@/lib/utils'

type Props = {
  // null mientras falten notas por completar.
  finalGrade: number | null
  passingScore: number
  scaleMax: number
  className?: string
}

const base = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold'

// El resultado siempre lleva ícono y texto. «Refuerzo» no es una falla, por eso no usa rojo.
export function GradeResultBadge({ finalGrade, passingScore, scaleMax, className }: Props) {
  if (finalGrade === null) return <span className={cn(base, 'bg-gold/15 text-warning-foreground', className)}>Pendiente</span>
  const approved = finalGrade >= passingScore
  const grade = `${finalGrade.toFixed(2)} / ${scaleMax}`
  return approved
    ? <span className={cn(base, 'bg-accent text-accent-foreground', className)}><Check className="size-3" strokeWidth={3} aria-hidden="true" />{grade} · Aprobado</span>
    : <span className={cn(base, 'bg-gold/15 text-warning-foreground', className)}><Clock className="size-3" strokeWidth={3} aria-hidden="true" />{grade} · Refuerzo</span>
}
