import { useAuthStore, type Role } from '@/store/authStore'

export type ModuleKey = 'attendance' | 'formation' | 'people' | 'ministries' | 'reports' | 'settings'

export function canRead(role: Role | null, _module: ModuleKey) { return role !== null }
export function canWrite(role: Role | null, module: ModuleKey) {
  if (role === 'admin') return true
  return role === 'operator' && (module === 'attendance' || module === 'formation')
}
export function usePermissions() {
  const role = useAuthStore((state) => state.role)
  return { role, canRead: (module: ModuleKey) => canRead(role, module), canWrite: (module: ModuleKey) => canWrite(role, module), isAdmin: role === 'admin', isReadOnly: role === 'viewer' }
}
