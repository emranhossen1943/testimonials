import { queryOptions } from '@tanstack/react-query'
import { api } from './client'

export interface Passkey {
  id: string
  name: string
  createdAt: string
}

export interface Account {
  email: string
  twoFactorEnabled: boolean
  recoveryCodesLeft: number
  passkeys: Passkey[]
}

export const accountQuery = queryOptions({ queryKey: ['account'], queryFn: () => api<Account>('/api/account') })

export const supportsPasskeys = () =>
  'PublicKeyCredential' in window && 'parseCreationOptionsFromJSON' in PublicKeyCredential

export async function addPasskey(name: string) {
  const options = await api<PublicKeyCredentialCreationOptionsJSON>('/api/account/passkeys/options', 'POST')
  const credential = await navigator.credentials.create({
    publicKey: PublicKeyCredential.parseCreationOptionsFromJSON(options),
  })
  await api('/api/account/passkeys', 'POST', { name, credential: (credential as PublicKeyCredential).toJSON() })
}

export async function signInWithPasskey() {
  const options = await api<PublicKeyCredentialRequestOptionsJSON>('/api/auth/login/passkey/options', 'POST')
  const credential = await navigator.credentials.get({
    publicKey: PublicKeyCredential.parseRequestOptionsFromJSON(options),
  })
  await api('/api/auth/login/passkey', 'POST', { credential: (credential as PublicKeyCredential).toJSON() })
}

/** Browsers report a cancelled or timed-out passkey prompt with this error. */
export function passkeyError(error: unknown) {
  return error instanceof DOMException ? new Error('The passkey request was cancelled or timed out. Try again when you’re ready.') : error
}
