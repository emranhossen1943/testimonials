import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { passkeyError, signInWithPasskey, supportsPasskeys } from '../../api/account'
import { api, ApiError, fieldErrors } from '../../api/client'
import { sessionQuery } from '../../api/session'
import { AuthLayout } from '../../components/AuthLayout'
import { Button, Checkbox, FormError, TextField } from '../../components/ui'

export function LoginPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [needsCode, setNeedsCode] = useState(false)

  const finish = async () => {
    await queryClient.fetchQuery({ ...sessionQuery, staleTime: 0 })
    // Only paths inside the app, so a crafted link can't send people to another site.
    const next = params.get('next') ?? ''
    await navigate(/^\/(?![/\\])/.test(next) ? next : '/dashboard', { replace: true })
  }

  const signIn = useMutation({
    mutationFn: () => api<{ twoFactorRequired: boolean }>('/api/auth/login', 'POST', { email, password, remember }),
    onSuccess: (result) => (result.twoFactorRequired ? setNeedsCode(true) : finish()),
  })
  const passkey = useMutation({ mutationFn: signInWithPasskey, onSuccess: finish })
  const resend = useMutation({ mutationFn: () => api('/api/auth/resend-confirmation', 'POST', { email }) })

  if (needsCode) return <TwoFactorStep remember={remember} onDone={finish} />

  const unconfirmed = signIn.error instanceof ApiError && signIn.error.code === 'email_not_confirmed'
  return (
    <AuthLayout title="Sign in" footer={<>New here? <Link className="font-semibold text-brand underline" to="/register">Create an account</Link></>}>
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          passkey.reset()
          signIn.mutate()
        }}
      >
        <TextField label="Email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} />
        <div>
          <TextField label="Password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
          <Link className="mt-1 inline-block text-sm text-brand underline" to="/forgot-password">Forgot your password?</Link>
        </div>
        <Checkbox label="Keep me signed in" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
        {unconfirmed ? (
          <div role="alert" className="rounded-md bg-notice-soft px-4 py-3 text-notice">
            <p>Confirm your email first. We sent a link to {email}.</p>
            {resend.isSuccess ? (
              <p className="mt-1 font-semibold">Sent. Check your inbox.</p>
            ) : (
              <button type="button" className="mt-1 font-semibold underline" onClick={() => resend.mutate()}>Send the link again</button>
            )}
            <FormError error={resend.error} />
          </div>
        ) : (
          <FormError error={signIn.error ?? passkeyError(passkey.error)} />
        )}
        <Button type="submit" className="w-full" busy={signIn.isPending}>Sign in</Button>
      </form>
      {supportsPasskeys() && (
        <Button
          look="secondary"
          className="w-full"
          busy={passkey.isPending}
          onClick={() => {
            signIn.reset()
            passkey.mutate()
          }}
        >
          Sign in with a passkey
        </Button>
      )}
    </AuthLayout>
  )
}

function TwoFactorStep({ remember, onDone }: { remember: boolean; onDone: () => Promise<void> }) {
  const [code, setCode] = useState('')
  const [isRecoveryCode, setIsRecoveryCode] = useState(false)
  const verify = useMutation({
    mutationFn: () => api('/api/auth/login/2fa', 'POST', { code, isRecoveryCode, remember }),
    onSuccess: onDone,
  })

  return (
    <AuthLayout
      title="Enter your code"
      intro={isRecoveryCode ? 'Use one of the recovery codes you saved. Each works once.' : 'Open your authenticator app and enter the 6-digit code.'}
    >
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          verify.mutate()
        }}
      >
        <TextField
          key={String(isRecoveryCode)}
          label={isRecoveryCode ? 'Recovery code' : 'Code'}
          autoFocus
          autoComplete="one-time-code"
          inputMode={isRecoveryCode ? 'text' : 'numeric'}
          value={code}
          onChange={(event) => setCode(event.target.value)}
          error={fieldErrors(verify.error).code}
        />
        <FormError error={verify.error} fields={['code']} />
        <Button type="submit" className="w-full" busy={verify.isPending}>Continue</Button>
      </form>
      <Button
        look="quiet"
        className="w-full"
        onClick={() => {
          setIsRecoveryCode(!isRecoveryCode)
          setCode('')
          verify.reset()
        }}
      >
        {isRecoveryCode ? 'Use my authenticator app' : 'Use a recovery code'}
      </Button>
    </AuthLayout>
  )
}
