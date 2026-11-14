import { MinistriesList } from '@/features/ministries'

export function MinistriesPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold md:text-3xl">Ministerios</h1>
      <MinistriesList />
    </div>
  )
}
