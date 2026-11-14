import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { UserAccessManager } from '@/features/auth/components/UserAccessManager'

export function AccessSettingsPage() {
  return (
    <div className="space-y-4">
      <Link to="/settings" className="-ml-2 inline-flex min-h-11 items-center gap-0.5 rounded-lg px-2 font-semibold text-primary hover:bg-secondary">
        <ChevronLeft className="size-5" aria-hidden="true" /> Administración
      </Link>
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">Usuarios y permisos</h1>
        <p className="mt-1 text-sm text-muted-foreground">El correo y la contraseña se administran en Supabase Auth.</p>
      </div>
      <UserAccessManager />
    </div>
  )
}
