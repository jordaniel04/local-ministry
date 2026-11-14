import { useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

type Props = {
  title: string
  children: ReactNode
  // Abierta de inicio también en celular. En pantallas anchas siempre empieza abierta.
  defaultOpen?: boolean
}

export function DataSection({ title, children, defaultOpen = false }: Props) {
  const [open, setOpen] = useState(() => defaultOpen || window.matchMedia('(min-width: 1024px)').matches)

  return (
    <section className="py-1">
      <h2>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="flex min-h-12 w-full items-center justify-between text-left text-base font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {title}
          <ChevronDown className={cn('size-4 text-muted-foreground transition-transform', open && 'rotate-180')} aria-hidden="true" />
        </button>
      </h2>
      {open && <div className="pb-3">{children}</div>}
    </section>
  )
}
