import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { QRCodeSVG } from 'qrcode.react'
import { useState } from 'react'
import { accountQuery, addPasskey, passkeyError, supportsPasskeys, type Account } from '../api/account'
import { api, fieldErrors } from '../api/client'
import { CancelledError, useConfirmedAction } from '../components/passwordConfirmation'
import { Button, Card, FormError, Loading, PageHeader, TextField } from '../components/ui'
import { usePageTitle } from '../usePageTitle'

/** A mutation that may ask for the password first and reloads the account afterwards. */
function useAccountAction<T = void, V = void>(action: (value: V) => Promise<T>) {
  const queryClient = useQueryClient()
  const confirmed = useConfirmedAction()
  const mutation = useMutation({
    mutationFn: (value: V) => confirmed(() => action(value)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: accountQuery.queryKey }),
  })
  return { ...mutation, error: mutation.error instanceof CancelledError ? null : mutation.error }
}

export function AccountPage() {
  usePageTitle('Account')
  const { data: account, error } = useQuery(accountQuery)

  return (
    <>
      <PageHeader title="Account" intro={account?.email} />
      {error && <FormError error={error} />}
      {!account && !error && <Loading />}
      {account && (
        <div className="space-y-6">
          <TwoFactor account={account} />
          <Passkeys account={account} />
          <ChangeEmail />
          <ChangePassword />
        </div>
      )}
    </>
  )
}

function TwoFactor({ account }: { account: Account }) {
  const [code, setCode] = useState('')
  const setup = useMutation({ mutationFn: () => api<{ key: string; uri: string }>('/api/account/2fa/setup', 'POST') })
  const enable = useAccountAction(() => api<{ codes: string[] }>('/api/account/2fa/enable', 'POST', { code }))
  const replace = useAccountAction(() => api<{ codes: string[] }>('/api/account/2fa/recovery-codes', 'POST'))
  const disable = useAccountAction(() => api('/api/account/2fa/disable', 'POST'))
  const newCodes = replace.data?.codes ?? enable.data?.codes

  return (
    <Card title="Two-factor authentication">
      {account.twoFactorEnabled ? (
        <div className="space-y-4">
          <p>On. Signing in needs a code from your authenticator app. You have {account.recoveryCodesLeft} recovery codes left.</p>
          {newCodes && (
            <div className="rounded-md bg-notice-soft p-4 text-notice">
              <p className="font-semibold">Save these recovery codes now. They won't be shown again.</p>
              <ul className="mt-3 grid gap-x-8 gap-y-1 font-mono sm:grid-cols-2" aria-label="Recovery codes">
                {newCodes.map((recoveryCode) => <li key={recoveryCode}>{recoveryCode}</li>)}
              </ul>
            </div>
          )}
          <FormError error={replace.error ?? disable.error} />
          <div className="flex flex-wrap gap-3">
            <Button look="secondary" busy={replace.isPending} onClick={() => replace.mutate()}>Get new recovery codes</Button>
            <Button
              look="secondary"
              busy={disable.isPending}
              onClick={() => disable.mutate(undefined, {
                onSuccess: () => {
                  setup.reset()
                  enable.reset()
                  replace.reset()
                  setCode('')
                },
              })}
            >
              Turn off
            </Button>
          </div>
        </div>
      ) : setup.data ? (
        <form
          className="grid gap-6 sm:grid-cols-[auto_1fr]"
          onSubmit={(event) => {
            event.preventDefault()
            enable.mutate()
          }}
        >
          <QRCodeSVG value={setup.data.uri} size={176} marginSize={2} title="QR code for your authenticator app" />
          <div className="min-w-0 space-y-4">
            <p>
              Scan this with your authenticator app, or enter this key: <code className="font-mono text-sm break-all">{setup.data.key}</code>
            </p>
            <TextField
              label="Code from the app"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              error={fieldErrors(enable.error).code}
            />
            <FormError error={enable.error} fields={['code']} />
            <Button type="submit" busy={enable.isPending}>Turn on</Button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <p className="text-muted">Ask for a code from your phone when you sign in, so a stolen password isn't enough.</p>
          <FormError error={setup.error} />
          <Button busy={setup.isPending} onClick={() => setup.mutate()}>Set up</Button>
        </div>
      )}
    </Card>
  )
}

function Passkeys({ account }: { account: Account }) {
  const [name, setName] = useState('')
  const add = useAccountAction(() => addPasskey(name))
  const remove = useAccountAction((id: string) => api(`/api/account/passkeys/${id}`, 'DELETE'))

  return (
    <Card title="Passkeys">
      <p className="text-muted">Sign in with your fingerprint, face or device PIN instead of a password.</p>
      {account.passkeys.length > 0 && (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {account.passkeys.map((passkey) => (
            <li key={passkey.id} className="flex items-center justify-between gap-4 py-2">
              <span className="min-w-0">
                <span className="block truncate font-medium">{passkey.name}</span>
                <span className="text-sm text-muted">Added {new Date(passkey.createdAt).toLocaleDateString()}</span>
              </span>
              <Button look="quiet" aria-label={`Remove ${passkey.name}`} busy={remove.isPending} onClick={() => remove.mutate(passkey.id)}>Remove</Button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 space-y-4">
        <FormError error={remove.error} />
        {supportsPasskeys() ? (
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(event) => {
              event.preventDefault()
              add.mutate(undefined, { onSuccess: () => setName('') })
            }}
          >
            <div className="grow">
              <TextField label="Passkey name" placeholder="Work laptop" maxLength={60} value={name} onChange={(event) => setName(event.target.value)} />
            </div>
            <Button type="submit" busy={add.isPending}>Add passkey</Button>
          </form>
        ) : (
          <p>This browser doesn't support passkeys.</p>
        )}
        <FormError error={passkeyError(add.error)} />
      </div>
    </Card>
  )
}

function ChangeEmail() {
  const [email, setEmail] = useState('')
  const change = useAccountAction(() => api('/api/account/email', 'POST', { email }))
  return (
    <Card title="Change email">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          change.mutate()
        }}
      >
        <TextField label="New email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} error={fieldErrors(change.error).email} />
        <FormError error={change.error} fields={['email']} />
        {change.isSuccess && <p role="status">We sent a link to the new address. Your email changes when you open it.</p>}
        <Button type="submit" look="secondary" busy={change.isPending}>Send confirmation link</Button>
      </form>
    </Card>
  )
}

function ChangePassword() {
  const [password, setPassword] = useState('')
  const change = useAccountAction(() => api('/api/account/password', 'POST', { password }))
  return (
    <Card title="Change password">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          change.mutate(undefined, { onSuccess: () => setPassword('') })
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
          error={fieldErrors(change.error).password}
        />
        <FormError error={change.error} fields={['password']} />
        {change.isSuccess && <p role="status">Password changed.</p>}
        <Button type="submit" look="secondary" busy={change.isPending}>Change password</Button>
      </form>
    </Card>
  )
}
