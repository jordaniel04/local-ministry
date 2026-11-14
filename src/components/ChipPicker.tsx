import { cn } from '@/lib/utils'

type Props = {
  label: string
  items: { id: string; label: string }[]
  value: string | undefined
  onChange: (id: string) => void
}

// Fila de chips para elegir un elemento de una lista corta (ruta, ciclo, manual…).
export function ChipPicker({ label, items, value, onChange }: Props) {
  return (
    <div role="group" aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-pressed={item.id === value}
          onClick={() => onChange(item.id)}
          className={cn(
            'inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-full px-4 text-sm',
            item.id === value ? 'bg-primary font-semibold text-primary-foreground' : 'bg-secondary text-secondary-foreground',
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}
