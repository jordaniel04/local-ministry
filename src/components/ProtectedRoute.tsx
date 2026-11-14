import { Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'

type Props = { children: React.ReactNode; roles?: Array<'admin' | 'operator' | 'viewer'> }

export function ProtectedRoute({ children, roles }: Props) {
  const { user, role, isLoading, error } = useAuthStore()
  if (error) return <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center"><p role="alert">{error}</p><button className="rounded-md bg-primary px-4 py-2 text-primary-foreground" onClick={() => window.location.reload()}>Reintentar</button></div>
  // Si ya existe una sesión cacheada, dejamos visible la aplicación mientras
  // Supabase la valida en segundo plano. Solo bloqueamos el primer arranque.
  if (isLoading && !user) return <div className="min-h-screen flex items-center justify-center"><div className="size-6 animate-spin rounded-full border-2 border-primary border-t-transparent" aria-label="Verificando sesión" /></div>
  if (!user) return <Navigate to="/login" replace />
  if (roles && (!role || !roles.includes(role))) return <Navigate to="/dashboard" replace />
  return <>{children}</>
}
