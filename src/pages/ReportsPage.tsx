import { BarChart3 } from 'lucide-react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { QuarterlyReport } from '@/features/reports/QuarterlyReport'

export function ReportsPage() {
  const [searchParams] = useSearchParams()
  const personId = searchParams.get('person')

  // El avance en la ruta ahora vive en Formación; se conservan los enlaces antiguos.
  if (searchParams.get('view') === 'route' || personId) {
    return <Navigate to={personId ? `/formation?section=route&person=${encodeURIComponent(personId)}` : '/formation?section=route'} replace />
  }

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><BarChart3 className="size-5" /></span>
          <div>
            <h1 className="text-2xl font-bold">Reportes</h1>
            <p className="mt-1 text-sm text-muted-foreground">Estadística trimestral para el informe ministerial. El avance de cada persona está en Formación.</p>
          </div>
        </div>
      </header>
      <QuarterlyReport />
    </div>
  )
}
