import { useState } from 'react'
import { CheckCircle, Circle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { useSaveLessonProgress } from '../hooks/useFormation'
import type { LessonWithProgress } from '../types'

type Props = {
  lesson: LessonWithProgress
  personId: string
  index: number
}

export function LessonProgressRow({ lesson, personId, index }: Props) {
  const save = useSaveLessonProgress()
  const [editing, setEditing] = useState(false)
  const [score, setScore] = useState(lesson.progress?.score?.toString() ?? '')
  const [notes, setNotes] = useState(lesson.progress?.score_notes ?? '')

  const completed = lesson.progress?.completed ?? false

  async function toggleCompleted() {
    await save.mutateAsync({
      id: lesson.progress?.id,
      person_id: personId,
      lesson_id: lesson.id,
      completed: !completed,
      completed_at: !completed ? new Date().toISOString() : null,
      score: lesson.progress?.score ?? null,
      score_notes: lesson.progress?.score_notes ?? null,
    })
  }

  async function handleSaveScore() {
    const parsedScore = score ? parseFloat(score) : null
    await save.mutateAsync({
      id: lesson.progress?.id,
      person_id: personId,
      lesson_id: lesson.id,
      completed: completed,
      completed_at: lesson.progress?.completed_at ?? null,
      score: parsedScore,
      score_notes: notes || null,
    })
    setEditing(false)
  }

  return (
    <div className={cn('py-2 border-b last:border-0', completed && 'opacity-80')}>
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <button
          onClick={toggleCompleted}
          disabled={save.isPending}
          aria-label={completed ? `Marcar lección ${index + 1} como pendiente` : `Marcar lección ${index + 1} como completada`}
          aria-pressed={completed}
          className="-my-1 -ml-2 flex size-11 shrink-0 items-center justify-center text-muted-foreground transition-colors hover:text-primary"
        >
          {completed
            ? <CheckCircle className="size-6 text-primary" aria-hidden="true" />
            : <Circle className="size-6" aria-hidden="true" />
          }
        </button>

        {/* Contenido */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-muted-foreground w-5">{index + 1}.</span>
            <span className={cn('text-sm', completed && 'line-through text-muted-foreground')}>
              {lesson.title}
            </span>
            {lesson.progress?.score != null && (
              <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">
                {lesson.progress.score.toFixed(1)}
              </span>
            )}
            <button
              onClick={() => setEditing((v) => !v)}
              className="text-xs text-muted-foreground hover:text-foreground underline-offset-2 hover:underline"
            >
              {editing ? 'Cancelar' : lesson.progress?.score != null ? 'Editar nota' : 'Agregar nota'}
            </button>
          </div>

          {/* Panel de nota */}
          {editing && (
            <div className="mt-2 space-y-2 pl-1">
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={score}
                  onChange={(e) => setScore(e.target.value)}
                  placeholder="Nota (0-100)"
                  aria-label="Nota de la lección, de 0 a 100" className="h-11 w-36 text-base md:h-9 md:text-sm"
                />
              </div>
              <Textarea
                value={notes}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNotes(e.target.value)}
                placeholder="Observaciones del evaluador..."
                rows={2}
                className="text-sm"
              />
              <Button onClick={handleSaveScore} disabled={save.isPending}>
                Guardar
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
