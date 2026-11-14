import { useState } from 'react'
import { MoreVertical } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export type RowMenuItem = {
  label: string
  onSelect: () => void
  destructive?: boolean
  disabled?: boolean
}

type Props = {
  label: string
  items: RowMenuItem[]
}

// Menú "⋯" con acciones secundarias de una fila; botón de 44 px y opciones de 44 px.
export function RowMenu({ label, items }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative shrink-0">
      <Button type="button" variant="ghost" size="icon" aria-label={label} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <MoreVertical />
      </Button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="absolute right-0 top-full z-20 mt-1 w-52 rounded-lg border bg-popover p-1 shadow-md">
            {items.map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={item.disabled}
                onClick={() => { setOpen(false); item.onSelect() }}
                className={cn('flex min-h-11 w-full items-center rounded-md px-3 text-left text-sm disabled:opacity-50', item.destructive ? 'text-destructive hover:bg-destructive/10' : 'hover:bg-muted')}
              >
                {item.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
