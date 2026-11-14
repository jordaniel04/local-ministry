import type { Tables, TablesInsert, TablesUpdate } from '@/types/supabase'

export type Task = Tables<'tasks'>
export type TaskInsert = TablesInsert<'tasks'>
export type TaskUpdate = TablesUpdate<'tasks'>

export type TaskStatus = 'pending' | 'in_progress' | 'done'
export type TaskType = 'visit' | 'administrative' | 'other'

export type TaskWithRelations = Task & {
  assigned_person: { first_name: string; last_name: string } | null
  related_person: { first_name: string; last_name: string } | null
  ministry: { name: string } | null
}

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  pending: 'Pendiente',
  in_progress: 'En progreso',
  done: 'Completada',
}

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  visit: 'Visita',
  administrative: 'Administrativa',
  other: 'Otra',
}

export const TASK_STATUS_COLORS: Record<TaskStatus, string> = {
  pending: 'bg-gold/15 text-warning-foreground',
  in_progress: 'bg-accent text-accent-foreground',
  done: 'bg-accent text-accent-foreground',
}

// Fecha local de hoy como YYYY-MM-DD, para comparar con `due_date` sin desfases de zona horaria.
function todayKey() {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function isTaskOverdue(task: Pick<Task, 'due_date' | 'status'>) {
  return Boolean(task.due_date) && task.status !== 'done' && (task.due_date as string) < todayKey()
}

export function formatTaskDate(dueDate: string) {
  return new Date(`${dueDate}T12:00:00`).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })
}
