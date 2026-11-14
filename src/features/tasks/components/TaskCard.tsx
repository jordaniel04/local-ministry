import { useState } from 'react'
import { CalendarDays, Check, Clock, MoreVertical, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useConfirm } from '@/components/useConfirm'
import { cn } from '@/lib/utils'
import { useUpdateTaskStatus, useDeleteTask } from '../hooks/useTasks'
import {
  TASK_STATUS_LABELS,
  TASK_TYPE_LABELS,
  TASK_STATUS_COLORS,
  formatTaskDate,
  isTaskOverdue,
} from '../types'
import type { TaskWithRelations, TaskStatus } from '../types'

type Props = {
  task: TaskWithRelations
  onEdit: (task: TaskWithRelations) => void
}

export function TaskCard({ task, onEdit }: Props) {
  const updateStatus = useUpdateTaskStatus()
  const deleteTask = useDeleteTask()
  const confirm = useConfirm()
  const [showResultInput, setShowResultInput] = useState(false)
  const [resultNotes, setResultNotes] = useState(task.result_notes ?? '')
  const [menuOpen, setMenuOpen] = useState(false)

  const status = task.status as TaskStatus
  const StatusIcon = status === 'done' ? Check : Clock
  const assignedName = task.assigned_person
    ? `${task.assigned_person.last_name}, ${task.assigned_person.first_name}`
    : '—'
  const relatedName = task.related_person
    ? `${task.related_person.last_name}, ${task.related_person.first_name}`
    : null
  const overdue = isTaskOverdue(task)

  async function handleMarkDone() {
    await updateStatus.mutateAsync({ id: task.id, status: 'done', result_notes: resultNotes || undefined })
    setShowResultInput(false)
  }

  async function handleDelete() {
    setMenuOpen(false)
    if (!(await confirm({ title: `¿Eliminar la tarea "${task.title}"?` }))) return
    await deleteTask.mutateAsync(task.id)
  }

  return (
    <li className={cn('list-none space-y-2.5 rounded-2xl border bg-card p-4', overdue && 'border-destructive/50')}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold">{task.title}</h3>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', TASK_STATUS_COLORS[status])}>
              <StatusIcon className="size-3" strokeWidth={3} aria-hidden="true" />
              {TASK_STATUS_LABELS[status]}
            </span>
            {overdue && <span className="rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-semibold text-destructive">Vencida</span>}
            <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
              {TASK_TYPE_LABELS[task.task_type as keyof typeof TASK_TYPE_LABELS]}
            </span>
          </div>
        </div>

        <div className="relative -mr-2 -mt-2 shrink-0">
          <Button variant="ghost" size="icon" aria-label={`Más acciones de ${task.title}`} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
            <MoreVertical />
          </Button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} aria-hidden="true" />
              <div className="absolute right-0 top-full z-20 mt-1 w-40 rounded-lg border bg-popover p-1 shadow-md">
                <button type="button" onClick={() => { setMenuOpen(false); onEdit(task) }} className="flex min-h-11 w-full items-center rounded-md px-3 text-left text-sm hover:bg-muted">Editar</button>
                <button type="button" onClick={() => void handleDelete()} disabled={deleteTask.isPending} className="flex min-h-11 w-full items-center rounded-md px-3 text-left text-sm text-destructive hover:bg-destructive/10">Eliminar</button>
              </div>
            </>
          )}
        </div>
      </div>

      {task.description && <p className="text-sm text-muted-foreground">{task.description}</p>}

      <div className="space-y-1 text-sm text-muted-foreground">
        <p className="flex items-center gap-1.5"><User className="size-4 shrink-0" aria-hidden="true" /> {assignedName}{task.ministry?.name ? ` · ${task.ministry.name}` : ''}</p>
        {relatedName && <p className="flex items-center gap-1.5"><User className="size-4 shrink-0" aria-hidden="true" /> Para: {relatedName}</p>}
        <p className={cn('flex items-center gap-1.5', overdue && 'font-semibold text-destructive')}>
          <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
          {task.due_date ? `Vence ${formatTaskDate(task.due_date)}` : 'Sin fecha'}
        </p>
      </div>

      {status === 'done' && task.result_notes && (
        <p className="rounded-lg bg-muted/50 px-3 py-2 text-sm">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Resultado: </span>
          {task.result_notes}
        </p>
      )}

      {status !== 'done' && (
        showResultInput ? (
          <div className="space-y-2">
            <Textarea
              placeholder="Notas del resultado (opcional)…"
              aria-label="Notas del resultado"
              value={resultNotes}
              onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) => setResultNotes(event.target.value)}
              rows={2}
              className="text-base"
            />
            <div className="flex gap-2">
              <Button className="h-12 flex-1 md:h-10" onClick={() => void handleMarkDone()} disabled={updateStatus.isPending}>Marcar como completada</Button>
              <Button variant="ghost" className="h-12 md:h-10" onClick={() => setShowResultInput(false)}>Cancelar</Button>
            </div>
          </div>
        ) : (
          <div className="flex gap-2.5">
            <Button className="h-12 flex-1 md:h-10" onClick={() => setShowResultInput(true)}>Completar</Button>
            {status === 'pending' && (
              <Button variant="outline" className="h-12 border-primary px-5 text-primary md:h-10" onClick={() => updateStatus.mutate({ id: task.id, status: 'in_progress' })} disabled={updateStatus.isPending}>
                Iniciar
              </Button>
            )}
          </div>
        )
      )}
    </li>
  )
}
