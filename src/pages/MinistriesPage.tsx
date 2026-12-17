import { AdminPageHeader } from '@/components/AdminPageHeader'
import { MinistriesList } from '@/features/ministries'

export function MinistriesPage() {
  return (
    <div className="space-y-4">
      <AdminPageHeader title="Ministerios y líderes" description="Listado de los ministerios de la iglesia y quién los lidera." />
      <MinistriesList />
    </div>
  )
}
