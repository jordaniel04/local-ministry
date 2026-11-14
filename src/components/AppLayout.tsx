import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { BookOpen, BarChart3, Church, LayoutDashboard, LogOut, Sun, Moon, Settings2, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { signOut } from '@/features/auth/hooks/useAuth'
import { useThemeStore } from '@/store/themeStore'
import { usePermissions } from '@/features/auth/permissions'

const navItems = [
  { to: '/dashboard', match: ['/dashboard'], icon: LayoutDashboard, label: 'Inicio' },
  { to: '/people', match: ['/people'], icon: Users, label: 'Personas' },
  { to: '/formation', match: ['/formation'], icon: BookOpen, label: 'Formación' },
  { to: '/ministries', match: ['/ministries', '/tasks', '/leader-tracking'], icon: Church, label: 'Ministerios' },
  { to: '/reports', match: ['/reports'], icon: BarChart3, label: 'Reportes' },
  { to: '/settings', match: ['/settings'], icon: Settings2, label: 'Administración' },
]

export function AppLayout() {
  const navigate = useNavigate()
  const { isDark, toggle } = useThemeStore()
  const { role } = usePermissions()
  const { pathname } = useLocation()
  const isActiveItem = (match: string[]) => match.some((path) => pathname === path || pathname.startsWith(`${path}/`))
  const visibleNavItems = navItems.filter((item) => item.to !== '/settings' || role === 'admin')

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  return (
    <div className="flex h-screen bg-background">

      {/* ── Sidebar lateral — solo visible en md+ ── */}
      <aside className="hidden md:flex w-56 flex-col border-r border-border bg-sidebar shrink-0">
        <div className="h-14 flex items-center px-4 border-b border-sidebar-border">
          <span className="font-semibold text-sidebar-foreground tracking-wide">ESLIDER</span>
        </div>

        <nav className="flex-1 py-4 space-y-1 px-2">
          {visibleNavItems.map(({ to, match, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={(event) => {
                event.preventDefault()
                navigate(to)
              }}
              className={() =>
                cn(
                  'flex items-center gap-3 px-2 py-2 rounded-md border-l-[3px] border-transparent text-sm transition-colors',
                  'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                  isActiveItem(match) && 'border-gold bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-2 border-t border-sidebar-border space-y-1">
          <button
            onClick={toggle}
            className={cn(
              'flex items-center gap-3 px-2 py-2 rounded-md text-sm w-full transition-colors',
              'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
            )}
          >
            {isDark ? <Sun className="h-4 w-4 shrink-0" /> : <Moon className="h-4 w-4 shrink-0" />}
            <span>{isDark ? 'Tema claro' : 'Tema oscuro'}</span>
          </button>
          <button
            onClick={handleSignOut}
            className={cn(
              'flex items-center gap-3 px-2 py-2 rounded-md text-sm w-full transition-colors',
              'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* ── Contenido principal ── */}
      <main className="flex-1 overflow-y-auto">
        {/* Header móvil */}
        <div className="md:hidden flex items-center justify-between px-4 h-12 border-b border-border bg-background sticky top-0 z-10">
          <span className="font-semibold text-sm tracking-wide">ESLIDER</span>
          <div className="flex items-center gap-1">
            <button
              onClick={toggle}
              className="p-2 rounded-md text-muted-foreground hover:text-foreground"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              onClick={handleSignOut}
              className="p-2 rounded-md text-muted-foreground hover:text-foreground"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-4 md:p-6 pb-24 md:pb-6">
          <Outlet />
        </div>
      </main>

      {/* ── Bottom navigation — solo visible en móvil ── */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-sidebar border-t border-sidebar-border z-20">
        <div className="flex items-center justify-around px-2 h-16">
          {visibleNavItems.map(({ to, match, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              onClick={(event) => {
                event.preventDefault()
                navigate(to)
              }}
              className={() =>
                cn(
                  'flex flex-col items-center gap-0.5 px-1 py-1 rounded-lg flex-1 min-w-0 transition-colors',
                  isActiveItem(match)
                    ? 'text-primary'
                    : 'text-muted-foreground'
                )
              }
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-medium leading-none">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
