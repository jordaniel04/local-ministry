import { LeaderSessionsList } from '@/features/leader-tracking'
import { Link, useSearchParams } from 'react-router-dom'

export function LeaderTrackingPage() {
  const [searchParams] = useSearchParams()
  const personId = searchParams.get('person')
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">Seguimiento 1:1</h1>
        {personId && <Link to={`/people/${personId}`} className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline">← Volver a la ficha de la persona</Link>}
      </div>
      <LeaderSessionsList />
    </div>
  )
}
