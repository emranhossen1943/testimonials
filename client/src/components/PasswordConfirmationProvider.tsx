import { useMutation } from '@tanstack/react-query'
import { useCallback, useState, type ReactNode } from 'react'
import { api, fieldErrors } from '../api/client'
import { CancelledError, PasswordConfirmationContext } from './passwordConfirmation'
import { Button, Dialog, FormError, TextField } from './ui'

interface Request {
  resolve: () => void
  reject: (error: Error) => void
}

export function PasswordConfirmationProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<Request | null>(null)
  const ask = useCallback(() => new Promise<void>((resolve, reject) => setRequest({ resolve, reject })), [])

  return (
    <PasswordConfirmationContext value={ask}>
      {children}
      {request && (
        <PasswordDialog
          onConfirmed={() => {
            setRequest(null)
            request.resolve()
          }}
          onClose={() => {
            setRequest(null)
            request.reject(new CancelledError('Cancelled. Nothing was changed.'))
          }}
        />
      )}
    </PasswordConfirmationContext>
  )
}

function PasswordDialog({ onConfirmed, onClose }: { onConfirmed: () => void; onClose: () => void }) {
  const [password, setPassword] = useState('')
  const confirm = useMutation({
    mutationFn: () => api('/api/account/confirm-password', 'POST', { password }),
    onSuccess: onConfirmed,
  })

  return (
    <Dialog title="Confirm your password" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          confirm.mutate()
        }}
      >
        <p className="text-muted">This protects your account. We won't ask again for 15 minutes.</p>
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          autoFocus
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={fieldErrors(confirm.error).password}
        />
        <FormError error={confirm.error} fields={['password']} />
        <div className="flex justify-end gap-3">
          <Button look="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" busy={confirm.isPending}>Confirm</Button>
        </div>
      </form>
    </Dialog>
  )
}
