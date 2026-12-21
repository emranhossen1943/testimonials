import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { api, fieldErrors } from '../../api/client'
import { AuthLayout } from '../../components/AuthLayout'
import { Button, FormError, TextField } from '../../components/ui'

export function RegisterPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const register = useMutation({ mutationFn: () => api('/api/auth/register', 'POST', { email, password }) })

  if (register.isSuccess) {
    return (
      <AuthLayout
        title="Check your email"
        intro={`We sent a message to ${email}. Open the link in it to finish creating your account.`}
        footer={<Link className="font-semibold text-brand underline" to="/login">Go to sign in</Link>}
      />
    )
  }

  const errors = fieldErrors(register.error)
  return (
    <AuthLayout
      title="Create your account"
      intro="Collect up to 100 testimonials in each of 3 spaces for free."
      footer={<>Already have an account? <Link className="font-semibold text-brand underline" to="/login">Sign in</Link></>}
    >
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          register.mutate()
        }}
      >
        <TextField label="Email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} error={errors.email} />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          hint="At least 8 characters, with a letter and a number."
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
        />
        <FormError error={register.error} fields={['email', 'password']} />
        <Button type="submit" className="w-full" busy={register.isPending}>Create account</Button>
      </form>
    </AuthLayout>
  )
}
