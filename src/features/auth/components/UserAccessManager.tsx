import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, ChevronUp, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { ROLE_LABELS, type Role, useAuthStore } from '@/store/authStore'

const roles: Role[] = ['admin', 'operator', 'viewer']
const modules = [['attendance', 'Asistencia'], ['formation', 'Formación'], ['people', 'Personas'], ['ministries', 'Ministerios'], ['reports', 'Reportes']] as const
type ModuleKey = (typeof modules)[number][0]
type Permission = { profile_id: string; module_key: ModuleKey; can_write: boolean }
type NewUserRole = 'operator' | 'viewer'

const EMPTY_FORM = { email: '', fullName: '', password: '', role: 'viewer' as NewUserRole, attendance: false }

function initials(name: string | null) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
  return `${parts[0]?.[0] ?? '?'}${parts.length > 1 ? parts[parts.length - 1][0] : ''}`.toUpperCase()
}

function RoleChip({ role }: { role: Role }) {
  return (
    <span className={cn('inline-flex rounded-full px-2.5 py-1 text-xs font-semibold', role === 'viewer' ? 'bg-secondary text-secondary-foreground' : 'bg-accent text-accent-foreground')}>
      {ROLE_LABELS[role]}
    </span>
  )
}

export function UserAccessManager() {
  const queryClient = useQueryClient()
  // La tabla profile_module_permissions aún no está en los tipos generados de Supabase.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabase as any
  const currentUserId = useAuthStore((state) => state.user?.id)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)

  const users = useQuery({ queryKey: ['profiles'], queryFn: async () => { const { data, error } = await supabase.from('profiles').select('id, full_name, role').order('full_name'); if (error) throw error; return data ?? [] } })
  const permissions = useQuery({ queryKey: ['profile-module-permissions'], queryFn: async () => { const { data, error } = await db.from('profile_module_permissions').select('profile_id, module_key, can_write'); if (error) throw error; return (data ?? []) as Permission[] } })
  const updateRole = useMutation({ mutationFn: async ({ id, role }: { id: string; role: Role }) => { const { error } = await supabase.from('profiles').update({ role }).eq('id', id); if (error) throw error }, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['profiles'] }) })
  const updatePermission = useMutation({ mutationFn: async ({ profileId, moduleKey, canWrite }: { profileId: string; moduleKey: ModuleKey; canWrite: boolean }) => { const { error } = await db.from('profile_module_permissions').upsert({ profile_id: profileId, module_key: moduleKey, can_write: canWrite }, { onConflict: 'profile_id,module_key' }); if (error) throw error }, onSuccess: () => queryClient.invalidateQueries({ queryKey: ['profile-module-permissions'] }) })
  const createUser = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('create-internal-user', { body: { email: form.email, fullName: form.fullName, password: form.password, role: form.role, writableModules: form.role === 'operator' && form.attendance ? ['attendance'] : [] } })
      if (error) throw error
      if (data?.error) throw new Error(data.error)
      return data
    },
    onSuccess: () => {
      setForm(EMPTY_FORM)
      setDialogOpen(false)
      queryClient.invalidateQueries({ queryKey: ['profiles'] })
    },
  })

  const canWrite = (profileId: string, moduleKey: ModuleKey) => permissions.data?.some((p) => p.profile_id === profileId && p.module_key === moduleKey && p.can_write) ?? false

  function handleDialogChange(next: boolean) {
    setDialogOpen(next)
    if (!next) { setForm(EMPTY_FORM); setShowPassword(false); createUser.reset() }
  }

  if (users.isLoading) return <div className="h-48 animate-pulse rounded-2xl bg-muted" aria-label="Cargando usuarios" />

  return (
    <div className="space-y-4">
      <Button type="button" onClick={() => setDialogOpen(true)} className="h-12 w-full md:ml-auto md:flex md:h-11 md:w-auto md:px-5">
        <Plus className="size-4" aria-hidden="true" /> Nuevo usuario
      </Button>

      {createUser.isSuccess && <p role="status" className="text-sm text-primary">Usuario creado correctamente.</p>}

      {users.isError || permissions.isError ? (
        <p role="alert" className="text-sm text-destructive">No se pudieron cargar los accesos.</p>
      ) : (
        <ul className="overflow-hidden rounded-2xl border">
          {users.data?.map((profile) => {
            const role = (profile.role as Role) || 'viewer'
            const isCurrentUser = profile.id === currentUserId
            const isOpen = expanded === profile.id
            const name = profile.full_name || 'Usuario sin nombre'
            return (
              <li key={profile.id} className={cn('border-b last:border-b-0', isOpen && 'bg-secondary')}>
                <button type="button" aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? null : profile.id)} className="flex min-h-[4.5rem] w-full items-center gap-3 px-3.5 py-2.5 text-left">
                  <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground">{initials(profile.full_name)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{name}{isCurrentUser && <span className="ml-1.5 text-xs font-medium text-muted-foreground">· Tu cuenta</span>}</span>
                    <span className="mt-1 block"><RoleChip role={role} /></span>
                  </span>
                  {isOpen ? <ChevronUp className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" /> : <ChevronDown className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />}
                </button>

                {isOpen && (
                  <div className="space-y-3 px-3.5 pb-4">
                    <div role="group" aria-label={`Rol de ${name}`}>
                      <p className="mb-1.5 text-sm font-semibold text-secondary-foreground">Rol</p>
                      <div className="flex rounded-xl border bg-background p-1">
                        {roles.map((value) => (
                          <button
                            key={value}
                            type="button"
                            aria-pressed={role === value}
                            disabled={updateRole.isPending || isCurrentUser}
                            onClick={() => role !== value && updateRole.mutate({ id: profile.id, role: value })}
                            className={cn('min-h-11 flex-1 rounded-lg text-sm disabled:cursor-not-allowed', role === value ? 'bg-primary font-semibold text-primary-foreground' : 'text-muted-foreground')}
                          >
                            {ROLE_LABELS[value]}
                          </button>
                        ))}
                      </div>
                      {isCurrentUser && <p className="mt-1.5 text-xs text-muted-foreground">No puedes cambiar el rol de tu propia cuenta.</p>}
                    </div>

                    {role === 'operator' && (
                      <div>
                        <p className="mb-1.5 text-sm font-semibold text-secondary-foreground">Puede editar</p>
                        <ul className="overflow-hidden rounded-xl border bg-background">
                          {modules.map(([key, label]) => {
                            const on = canWrite(profile.id, key)
                            return (
                              <li key={key} className="flex min-h-[3.25rem] items-center justify-between gap-3 border-b px-3.5 last:border-b-0">
                                <span id={`perm-${profile.id}-${key}`}>{label}</span>
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={on}
                                  aria-labelledby={`perm-${profile.id}-${key}`}
                                  disabled={updatePermission.isPending}
                                  onClick={() => updatePermission.mutate({ profileId: profile.id, moduleKey: key, canWrite: !on })}
                                  className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60', on ? 'bg-primary' : 'bg-input')}
                                >
                                  <span className={cn('absolute top-1 size-5 rounded-full bg-background transition-all', on ? 'right-1' : 'left-1')} />
                                </button>
                              </li>
                            )
                          })}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {(updateRole.isError || updatePermission.isError) && <p role="alert" className="text-sm text-destructive">No se pudo guardar el cambio de acceso.</p>}

      <Dialog open={dialogOpen} onOpenChange={handleDialogChange}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Nuevo usuario</DialogTitle>
            <DialogDescription>El identificador no necesita ser un buzón real.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(event) => { event.preventDefault(); createUser.mutate() }} className="space-y-3">
            <label className="block text-sm font-semibold">Nombre completo
              <Input className="mt-1.5 h-12 font-normal" value={form.fullName} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, fullName: event.target.value })} autoComplete="off" />
            </label>
            <label className="block text-sm font-semibold">Correo o identificador
              <Input className="mt-1.5 h-12 font-normal" placeholder="usuario@usuarios.eslider" value={form.email} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, email: event.target.value })} autoComplete="off" spellCheck={false} />
            </label>
            <label className="block text-sm font-semibold">Contraseña temporal
              <span className="mt-1.5 flex gap-2">
                <Input className="h-12 font-normal" type={showPassword ? 'text' : 'password'} value={form.password} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, password: event.target.value })} autoComplete="new-password" />
                <Button type="button" variant="outline" className="h-12" onClick={() => setShowPassword((value) => !value)} aria-pressed={showPassword}>{showPassword ? 'Ocultar' : 'Ver'}</Button>
              </span>
              <span className="mt-1 block text-xs font-normal text-muted-foreground">Mínimo 8 caracteres.</span>
            </label>
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold">Rol</legend>
              <div className="flex rounded-xl bg-muted p-1">
                {(['operator', 'viewer'] as NewUserRole[]).map((value) => (
                  <button key={value} type="button" aria-pressed={form.role === value} onClick={() => setForm({ ...form, role: value })} className={cn('min-h-11 flex-1 rounded-lg text-sm', form.role === value ? 'bg-background font-semibold shadow-sm' : 'text-muted-foreground')}>{ROLE_LABELS[value]}</button>
                ))}
              </div>
            </fieldset>
            {form.role === 'operator' && (
              <label className="flex min-h-11 items-center gap-3 text-sm">
                <input type="checkbox" className="size-5 accent-primary" checked={form.attendance} onChange={(event) => setForm({ ...form, attendance: event.target.checked })} />
                Puede registrar asistencia
              </label>
            )}
            {createUser.isError && <p role="alert" className="text-sm text-destructive">{createUser.error instanceof Error ? createUser.error.message : 'No se pudo crear el usuario.'}</p>}
            <div className="flex gap-2 pt-1">
              <Button type="button" variant="outline" className="h-12" onClick={() => handleDialogChange(false)}>Cancelar</Button>
              <Button type="submit" className="h-12 flex-1" disabled={createUser.isPending || !form.fullName || !form.email || form.password.length < 8}>{createUser.isPending ? 'Creando…' : 'Crear usuario'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
