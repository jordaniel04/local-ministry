import { NavLink, Outlet } from 'react-router-dom'
import { cn } from '@/lib/utils'

export type SectionTab = { to: string; label: string }

type Props = { label: string; tabs: SectionTab[] }

export function SectionTabs({ label, tabs }: Props) {
  return (
    <div className="space-y-5">
      <nav aria-label={label} className="flex gap-1 overflow-x-auto border-b border-border">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              cn(
                'shrink-0 border-b-2 px-3 py-2 text-sm transition-colors',
                isActive
                  ? 'border-primary font-medium text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              )
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  )
}
