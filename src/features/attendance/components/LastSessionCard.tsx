import { Button } from '@/components/ui/button'
import { useSessionAttendance } from '../hooks/useAttendance'
import { useAttendanceRoster } from '../hooks/useAttendanceRoster'
import type { ClassSession } from '../types'

type Props = {
  session: ClassSession
  onOpen: () => void
}

export function LastSessionCard({ session, onOpen }: Props) {
  const roster = useAttendanceRoster()
  const records = useSessionAttendance(session.id)
  const rosterIds = new Set(roster.people.map((person) => person.id))
  const marked = (records.data ?? []).filter((record) => rosterIds.has(record.person_id)).length
  const total = roster.people.length
  const progress = total ? Math.round((marked / total) * 100) : 0

  return (
    <section aria-label="Última sesión" className="space-y-3.5 rounded-2xl border bg-secondary p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Última sesión</p>
      <div>
        <p className="text-xl font-bold">{session.title}</p>
        <p className="mt-0.5 text-sm capitalize text-muted-foreground">
          {new Date(`${session.session_date}T12:00:00`).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
      </div>
      <div>
        <div className="mb-1.5 flex justify-between text-sm">
          <b>{marked} de {total} marcados</b>
          <span className="text-muted-foreground">{Math.max(total - marked, 0)} pendientes</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-border" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Personas marcadas">
          <div className="h-full bg-primary" style={{ width: `${progress}%` }} />
        </div>
      </div>
      <Button className="h-13 w-full text-base" onClick={onOpen}>Tomar asistencia</Button>
    </section>
  )
}
