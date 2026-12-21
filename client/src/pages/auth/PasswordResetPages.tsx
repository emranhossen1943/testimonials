import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api, fieldErrors } from '../../api/client'
import { AuthLayout } from '../../components/AuthLayout'
import { buttonClass } from '../../components/styles'
import { Button, FormError, TextField } from '../../components/ui'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const send = useMutation({ mutationFn: () => api('/api/auth/forgot-password', 'POST', { email }) })

  if (send.isSuccess) {
    return <AuthLayout title="Check your email" intro={`If ${email} has an account, a link to choose a new password is on its way.`} />
  }
  return (
    <AuthLayout
      title="Reset your password"
      intro="Enter your email and we'll send you a link to choose a new one."
      footer={<Link className="font-semibold text-brand underline" to="/login">Back to sign in</Link>}
    >
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          send.mutate()
        }}
      >
        <TextField label="Email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} error={fieldErrors(send.error).email} />
        <FormError error={send.error} fields={['email']} />
        <Button type="submit" className="w-full" busy={send.isPending}>Send the link</Button>
      </form>
    </AuthLayout>
  )
}

export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const [password, setPassword] = useState('')
  const reset = useMutation({
    mutationFn: () => api('/api/auth/reset-password', 'POST', { userId: params.get('userId'), code: params.get('code'), password }),
  })

  if (reset.isSuccess) {
    return (
      <AuthLayout title="Password changed" intro="Sign in with your new password.">
        <Link to="/login" className={`${buttonClass()} w-full`}>Sign in</Link>
      </AuthLayout>
    )
  }
  return (
    <AuthLayout title="Choose a new password">
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          reset.mutate()
        }}
      >
        <TextField
          label="New password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          hint="At least 8 characters, with a letter and a number."
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={fieldErrors(reset.error).password}
        />
        <FormError error={reset.error} fields={['password']} />
        <Button type="submit" className="w-full" busy={reset.isPending}>Save password</Button>
      </form>
    </AuthLayout>
  )
}
