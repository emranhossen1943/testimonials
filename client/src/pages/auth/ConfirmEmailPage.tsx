import { useMutation } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { api } from '../../api/client'
import { AuthLayout } from '../../components/AuthLayout'
import { buttonClass } from '../../components/styles'
import { Button, FormError } from '../../components/ui'

export function ConfirmEmailPage() {
  const [params] = useSearchParams()
  const newEmail = params.get('email')
  // Needs a click, because mail scanners that open links would otherwise use up the code.
  const confirm = useMutation({
    mutationFn: () => api('/api/auth/confirm-email', 'POST', { userId: params.get('userId'), code: params.get('code'), email: newEmail }),
  })

  if (confirm.isSuccess) {
    return (
      <AuthLayout title="Email confirmed" intro={newEmail ? `From now on, sign in with ${newEmail}.` : 'Your account is ready.'}>
        <Link to="/login" className={`${buttonClass()} w-full`}>Sign in</Link>
      </AuthLayout>
    )
  }
  return (
    <AuthLayout title="Confirm your email" intro={newEmail ? `Use ${newEmail} for your account?` : 'One click and your account is ready.'}>
      <FormError error={confirm.error} />
      <Button className="w-full" busy={confirm.isPending} onClick={() => confirm.mutate()}>Confirm email</Button>
    </AuthLayout>
  )
}
