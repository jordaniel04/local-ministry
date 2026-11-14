import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PeopleList } from '@/features/people'
import { PersonForm } from '@/features/people'

export function PeoplePage() {
  const [formOpen, setFormOpen] = useState(false)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Personas</h1>
        <Button onClick={() => setFormOpen(true)} className="gap-1.5 px-4">
          <Plus aria-hidden="true" />
          Nueva<span className="hidden sm:inline">&nbsp;persona</span>
        </Button>
      </div>

      <PeopleList />

      <PersonForm open={formOpen} onClose={() => setFormOpen(false)} />
    </div>
  )
}
