// Las fechas llegan como YYYY-MM-DD; se interpretan a mediodía local para evitar desfases de zona horaria.
const parse = (date: string) => new Date(`${date}T12:00:00`)

export function todayKey() {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function formatSessionDate(date: string) {
  return parse(date).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function daysSince(date: string) {
  return Math.floor((parse(todayKey()).getTime() - parse(date).getTime()) / 86_400_000)
}

// Días sin sesión a partir de los cuales un líder "requiere sesión".
export const OVERDUE_AFTER_DAYS = 30
