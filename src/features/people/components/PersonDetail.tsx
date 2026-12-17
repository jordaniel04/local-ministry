import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronLeft, CircleAlert, Pencil, Phone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PersonFormationHistory } from '@/features/formation'
import { cn } from '@/lib/utils'
import { usePerson, useUpdatePerson } from '../hooks/usePeople'
import { getMissingPersonData } from '../missingData'
import { HOLY_SPIRIT_LABELS, MARITAL_STATUS_LABELS } from '../types'
import type { HolySpiritExperience, MaritalStatus, PersonType } from '../types'
import { AvatarUpload } from './AvatarUpload'
import { DataSection } from './DataSection'
import { ParticipationBadge } from './ParticipationBadge'
import { PersonBadge } from './PersonBadge'
import { PersonForm } from './PersonForm'

type Participation = 'active' | 'inactive' | null

const PARTICIPATION_OPTIONS: { value: 'active' | 'inactive' | 'unset'; label: string }[] = [
  { value: 'active', label: 'Activo' },
  { value: 'inactive', label: 'Inactivo' },
  { value: 'unset', label: 'Sin definir' },
]

function formatDate(date: string | null): string {
  if (!date) return '—'
  return new Date(`${date}T00:00:00`).toLocaleDateString('es', { day: '2-digit', month: 'long', year: 'numeric' })
}

function DataList({ children }: { children: ReactNode }) {
  return <dl className="grid grid-cols-[120px_minmax(0,1fr)] gap-x-3 gap-y-2.5 text-sm">{children}</dl>
}

function DataRow({ label, value, href }: { label: string; value: string; href?: string }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words font-medium">
        {href ? (
          <a href={href} className="inline-flex min-h-11 items-center gap-2 text-primary hover:underline md:min-h-0">
            <Phone className="size-4 shrink-0" aria-hidden="true" />{value}
          </a>
        ) : value}
      </dd>
    </>
  )
}

// Deja solo dígitos y el + inicial, para que el teléfono del celular pueda marcarlo.
function phoneHref(phone: string | null): string | undefined {
  const digits = phone?.replace(/[^\d+]/g, '') ?? ''
  return digits.replace(/\+/g, '').length >= 6 ? `tel:${digits}` : undefined
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="text-base font-semibold">{children}</h2>
}

export function PersonDetail() {
  const { id } = useParams<{ id: string }>()
  const { data: person, isLoading, error } = usePerson(id!)
  const updatePerson = useUpdatePerson()
  const [editOpen, setEditOpen] = useState(false)

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="h-40 animate-pulse rounded bg-muted" />
      </div>
    )
  }

  if (error || !person) return <p role="alert" className="text-sm text-destructive">Persona no encontrada.</p>

  const current = person
  const participation = current.participation_status as Participation
  const fullName = `${current.last_name}, ${current.first_name}`

  async function handleParticipationChange(value: 'active' | 'inactive' | 'unset') {
    try {
      await updatePerson.mutateAsync({ id: current.id, participation_status: value === 'unset' ? null : value })
    } catch {
      // La ficha conserva el valor guardado y muestra el error junto al selector.
    }
  }

  const missing = getMissingPersonData(current)

  return (
    <>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/people" className="-ml-2 inline-flex min-h-11 items-center gap-0.5 rounded-lg px-2 font-semibold text-primary hover:bg-accent/60">
            <ChevronLeft className="size-5" aria-hidden="true" />Personas
          </Link>
        </div>

        <header className="flex flex-col gap-4 rounded-2xl border bg-secondary p-5 sm:flex-row sm:items-center md:p-6">
          <AvatarUpload personId={current.id} personName={`${current.first_name} ${current.last_name}`} avatarUrl={current.avatar_url ?? null} />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold leading-tight tracking-tight md:text-3xl">{fullName}</h1>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <PersonBadge type={current.person_type as PersonType} />
              <ParticipationBadge status={participation} />
            </div>
            {missing.length > 0 && (
              <p className="mt-2.5 flex items-start gap-2 text-sm text-muted-foreground">
                <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning-foreground" aria-hidden="true" />
                <span>Faltan: {missing.join(', ')}.</span>
              </p>
            )}
          </div>
          <Button variant="outline" className="h-12 gap-2 border-primary px-5 text-primary sm:h-11" onClick={() => setEditOpen(true)}>
            <Pencil aria-hidden="true" />Editar
          </Button>
        </header>

        <div className="grid gap-7 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start">
          <div className="space-y-7">
            <section aria-label="Participación" className="space-y-2">
              <SectionTitle>Participación</SectionTitle>
              <div role="group" aria-label="Participación actual" className="flex rounded-xl bg-muted p-1 lg:inline-flex">
                {PARTICIPATION_OPTIONS.map(({ value, label }) => {
                  const selected = (participation ?? 'unset') === value
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={selected}
                      disabled={updatePerson.isPending}
                      onClick={() => { if (!selected) void handleParticipationChange(value) }}
                      className={cn(
                        'min-h-11 flex-1 rounded-lg px-5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60',
                        selected ? 'bg-background font-semibold shadow-sm' : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>
              <p className="text-sm text-muted-foreground">Inactivo señala a quien puede necesitar acompañamiento.</p>
              {updatePerson.isError && (
                <p role="alert" className="text-sm text-destructive">
                  {updatePerson.error?.message.includes('participation_status') ? 'Falta actualizar la base de datos para guardar este estado.' : 'No se pudo guardar el estado. Intenta de nuevo.'}
                </p>
              )}
            </section>

            <section aria-label="Formación" className="space-y-2">
              <div className="flex items-baseline justify-between gap-3">
                <SectionTitle>Formación</SectionTitle>
                <Link to={`/formation?section=route&person=${current.id}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline">Ver avance en la ruta →</Link>
              </div>
              <PersonFormationHistory personId={current.id} />
            </section>
          </div>

          <aside aria-label="Datos de la persona" className="divide-y rounded-2xl border bg-card px-4 py-2 md:px-5">
            <DataSection title="Contacto" defaultOpen>
              <DataList>
                <DataRow label="Teléfono" value={current.phone ?? '—'} href={phoneHref(current.phone)} />
                <DataRow label="Dirección" value={current.address ?? '—'} />
              </DataList>
            </DataSection>
            <DataSection title="Datos personales">
              <DataList>
                <DataRow label="Nacimiento" value={formatDate(current.birth_date)} />
                <DataRow label="Estado civil" value={current.marital_status ? MARITAL_STATUS_LABELS[current.marital_status as MaritalStatus] : '—'} />
              </DataList>
            </DataSection>
            <DataSection title="Historia espiritual">
              <DataList>
                <DataRow label="Conversión" value={formatDate(current.conversion_date)} />
                <DataRow label="Bautismo en agua" value={formatDate(current.water_baptism_date)} />
                <DataRow label="Espíritu Santo" value={HOLY_SPIRIT_LABELS[current.holy_spirit_experience as HolySpiritExperience]} />
                <DataRow label="Bautismo E.S." value={formatDate(current.holy_spirit_baptism_date)} />
              </DataList>
            </DataSection>
            {current.notes && (
              <DataSection title="Notas">
                <p className="whitespace-pre-wrap text-sm">{current.notes}</p>
              </DataSection>
            )}
          </aside>
        </div>
      </div>

      <PersonForm open={editOpen} onClose={() => setEditOpen(false)} person={current} />
    </>
  )
}
