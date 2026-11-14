import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

type Props = {
  title: string
  description: string
}

// Encabezado común de las pantallas dentro de Administración.
export function AdminPageHeader({ title, description }: Props) {
  return (
    <header className="space-y-2">
      <Link to="/settings" className="-ml-2 inline-flex min-h-11 items-center gap-0.5 rounded-lg px-2 font-semibold text-primary hover:bg-secondary">
        <ChevronLeft className="size-5" aria-hidden="true" /> Administración
      </Link>
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
    </header>
  )
}
