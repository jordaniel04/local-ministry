import { useCallback, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ConfirmContext, type ConfirmOptions } from './useConfirm'

type Props = { children: ReactNode }

type Pending = { options: ConfirmOptions; resolve: (accepted: boolean) => void }

export function ConfirmProvider({ children }: Props) {
  const [pending, setPending] = useState<Pending | null>(null)

  const confirm = useCallback(
    (options: ConfirmOptions) => new Promise<boolean>((resolve) => setPending({ options, resolve })),
    []
  )

  function finish(accepted: boolean) {
    pending?.resolve(accepted)
    setPending(null)
  }

  const destructive = pending?.options.destructive ?? true

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Dialog open={pending !== null} onOpenChange={(open) => { if (!open) finish(false) }}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{pending?.options.title}</DialogTitle>
            {pending?.options.description && <DialogDescription>{pending.options.description}</DialogDescription>}
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => finish(false)}>Cancelar</Button>
            <Button type="button" variant={destructive ? 'destructive' : 'default'} onClick={() => finish(true)}>
              {pending?.options.confirmLabel ?? (destructive ? 'Eliminar' : 'Confirmar')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ConfirmContext.Provider>
  )
}
