import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useTasks } from '../hooks/useTasks'
import { TaskCard } from './TaskCard'
import { TaskForm } from './TaskForm'
import { isTaskOverdue } from '../types'
import type { TaskWithRelations, TaskStatus } from '../types'

const FILTERS: { label: string; value: TaskStatus | 'all' }[] = [
  { label: 'Todas', value: 'all' },
  { label: 'Pendientes', value: 'pending' },
  { label: 'En progreso', value: 'in_progress' },
  { label: 'Completadas', value: 'done' },
]

const EMPTY_MESSAGES: Record<TaskStatus, string> = {
  pending: 'No hay tareas pendientes.',
  in_progress: 'No hay tareas en progreso.',
  done: 'No hay tareas completadas.',
}

export function TasksList() {
  const [searchParams] = useSearchParams()
  const personId = searchParams.get('person')
  const { data: tasks, isLoading, error } = useTasks()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<TaskWithRelations | undefined>()
  const [filter, setFilter] = useState<TaskStatus | 'all'>('all')

  if (error) return <p role="alert" className="text-sm text-destructive">Error al cargar tareas.</p>

  const all = (tasks ?? []).filter((task) => !personId || task.related_person_id === personId)
  const todo = all.filter((task) => task.status !== 'done').length
  const overdueCount = all.filter(isTaskOverdue).length
  // Las vencidas van primero; el resto conserva el orden original (más recientes antes).
  const filtered = all
    .filter((task) => filter === 'all' || task.status === filter)
    .sort((a, b) => Number(isTaskOverdue(b)) - Number(isTaskOverdue(a)))

  function openEdit(task: TaskWithRelations) {
    setEditing(task)
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditing(undefined)
  }

  return (
    <>
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">{todo} por hacer · {overdueCount} vencidas</p>

        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <Button onClick={() => setFormOpen(true)} className="h-12 md:order-2 md:ml-auto md:h-11 md:px-5">
            <Plus className="size-4" aria-hidden="true" />
            Nueva tarea
          </Button>
          <div role="group" aria-label="Estado" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:order-1 md:mx-0 md:flex-wrap md:px-0 md:pb-0">
            {FILTERS.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={filter === item.value}
                onClick={() => setFilter(item.value)}
                className={cn(
                  'inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-full px-4 text-sm',
                  filter === item.value ? 'bg-primary font-semibold text-primary-foreground' : 'bg-secondary text-secondary-foreground',
                )}
              >
                {item.label}
                {item.value !== 'all' && ` (${all.filter((task) => task.status === item.value).length})`}
                {item.value === 'all' && ` (${all.length})`}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, index) => <div key={index} className="h-32 animate-pulse rounded-2xl bg-muted" />)}
          </div>
        ) : filtered.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            {filter === 'all' ? 'No hay tareas registradas aún.' : EMPTY_MESSAGES[filter]}
          </p>
        ) : (
          <ul className="grid items-start gap-3 md:grid-cols-2">
            {filtered.map((task) => <TaskCard key={task.id} task={task} onEdit={openEdit} />)}
          </ul>
        )}
      </div>

      <TaskForm open={formOpen} onClose={closeForm} task={editing} />
    </>
  )
}
