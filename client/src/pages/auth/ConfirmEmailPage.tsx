import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { api, fieldErrors } from '../../api/client'
import { sessionQuery } from '../../api/session'
import { AuthLayout } from '../../components/AuthLayout'
import { buttonClass } from '../../components/styles'
import { Button, FormError, TextField } from '../../components/ui'

export function ConfirmEmailPage() {
  const [params] = useSearchParams()
  const [password, setPassword] = useState('')
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const confirm = useMutation({
    mutationFn: () => api('/api/auth/confirm-email', 'POST', { userId: params.get('userId'), code: params.get('code'), password }),
    onSuccess: async () => {
      await queryClient.fetchQuery({ ...sessionQuery, staleTime: 0 })
      await navigate('/dashboard', { replace: true })
    },
  })

  return (
    <AuthLayout
      title="Confirm your email"
      intro="Enter the password you chose, and you're in."
      footer={<Link className="font-semibold text-brand underline" to="/forgot-password">Forgot your password?</Link>}
    >
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          confirm.mutate()
        }}
      >
        <TextField label="Password" type="password" autoComplete="current-password" autoFocus value={password} onChange={(event) => setPassword(event.target.value)} error={fieldErrors(confirm.error).password} />
        <FormError error={confirm.error} fields={['password']} />
        <Button type="submit" className="w-full" busy={confirm.isPending}>Confirm email</Button>
      </form>
    </AuthLayout>
  )
}

/** Opened from the link that is sent to a new address. */
export function ConfirmEmailChangePage() {
  const [params] = useSearchParams()
  const email = params.get('email')
  // Needs a click, because mail scanners that open links would otherwise use up the code.
  const confirm = useMutation({
    mutationFn: () => api('/api/auth/confirm-email-change', 'POST', { userId: params.get('userId'), code: params.get('code'), email }),
  })

  if (confirm.isSuccess) {
    return (
      <AuthLayout title="Email changed" intro={`From now on, sign in with ${email}.`}>
        <Link to="/login" className={`${buttonClass()} w-full`}>Sign in</Link>
      </AuthLayout>
    )
  }
  return (
    <AuthLayout title="Confirm your new email" intro={`Use ${email} for your account?`}>
      <FormError error={confirm.error} />
      <Button className="w-full" busy={confirm.isPending} onClick={() => confirm.mutate()}>Confirm email</Button>
    </AuthLayout>
  )
}
