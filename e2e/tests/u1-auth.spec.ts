import { createHmac } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { evidence, hasNoSidewaysScroll } from '../support/evidence'
import { emailedLink, newEmail, password, signIn } from '../support/users'

const unit = 'u1-auth'

/** The code an authenticator app shows for this key now. */
function authenticatorCode(key: string) {
  const bits = [...key].map((c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0')).join('')
  const bytes = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)))
  const step = Buffer.alloc(8)
  step.writeBigInt64BE(BigInt(Math.floor(Date.now() / 30_000)))
  const hash = createHmac('sha1', bytes).update(step).digest()
  return String((hash.readUInt32BE(hash[19] & 15) & 0x7fffffff) % 1_000_000).padStart(6, '0')
}

async function submitLogin(page: Page, email: string, secret = password) {
  await expect(page).toHaveURL(/\/login/) // The account page has an email field too.
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(secret)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
}

async function confirmPassword(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'Confirm your password' })
  await dialog.getByLabel('Password').fill(password)
  await dialog.getByRole('button', { name: 'Confirm' }).click()
}

test('US-1: register, get reminded to confirm, confirm and reach the dashboard', async ({ page, request }) => {
  const email = newEmail()
  await page.goto('/spaces')
  await expect(page).toHaveURL('/login?next=%2Fspaces')
  await page.goto('/register')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await evidence(page, unit, 'US-1-AC1-register')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()

  await page.getByRole('link', { name: 'Go to sign in' }).click()
  await submitLogin(page, email)
  await expect(page.getByRole('alert')).toContainText('Confirm your email first')
  await evidence(page, unit, 'US-1-AC2-confirm-first')
  await page.getByRole('button', { name: 'Send the link again' }).click()
  await expect(page.getByText('Sent. Check your inbox.')).toBeVisible()

  await page.goto(await emailedLink(request, email))
  await page.getByLabel('Password').fill('not-my-password-1')
  await page.getByRole('button', { name: 'Confirm email' }).click()
  await expect(page.getByText('registered with another password')).toBeVisible()
  await page.getByLabel('Password').fill(password)
  await evidence(page, unit, 'US-1-AC3-confirm')
  await page.getByRole('button', { name: 'Confirm email' }).click()
  await expect(page).toHaveURL('/dashboard')
  await expect(page.getByText(email)).toBeVisible()

  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL('/login')
  await submitLogin(page, email)
  await expect(page).toHaveURL('/dashboard')
})

test('the email can be changed with a link sent to the new address', async ({ page, request }) => {
  await signIn(page)
  const changed = newEmail()
  await page.goto('/account')
  await page.getByLabel('New email').fill(changed)
  await page.getByRole('button', { name: 'Send confirmation link' }).click()
  await confirmPassword(page)
  await expect(page.getByText('We sent a link to the new address')).toBeVisible()
  await page.goto(await emailedLink(request, changed))
  await page.getByRole('button', { name: 'Confirm email' }).click()
  await expect(page.getByRole('heading', { name: 'Email changed' })).toBeVisible()
  await page.context().clearCookies()
  await page.goto('/login')
  await submitLogin(page, changed)
  await expect(page).toHaveURL('/dashboard')
})

test('US-2 AC1, AC3: two-factor needs a code at sign-in and a password to turn off', async ({ page }) => {
  const email = await signIn(page)
  await page.goto('/account')
  await page.getByRole('button', { name: 'Set up' }).click()
  await expect(page.getByRole('img', { name: 'QR code for your authenticator app' })).toBeVisible()
  await evidence(page, unit, 'US-2-AC1-qr-code')
  const key = (await page.locator('code').textContent())!
  await page.getByLabel('Code from the app').fill(authenticatorCode(key))
  await page.getByRole('button', { name: 'Turn on' }).click()
  const codes = page.getByRole('list', { name: 'Recovery codes' }).getByRole('listitem')
  await expect(codes).toHaveCount(8)
  const recoveryCode = (await codes.first().textContent())!
  await evidence(page, unit, 'US-2-AC1-recovery-codes')

  await page.getByRole('button', { name: 'Sign out' }).click()
  await submitLogin(page, email)
  await page.getByLabel('Code').fill('000000')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText("That code isn't valid")).toBeVisible()
  await page.getByLabel('Code').fill(authenticatorCode(key))
  await evidence(page, unit, 'US-2-AC1-code-at-sign-in')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page).toHaveURL('/dashboard')

  await page.getByRole('button', { name: 'Sign out' }).click()
  await submitLogin(page, email)
  await page.getByRole('button', { name: 'Use a recovery code' }).click()
  await page.getByLabel('Recovery code').fill(recoveryCode)
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page).toHaveURL('/dashboard')

  await page.goto('/account')
  await expect(page.getByText('You have 7 recovery codes left')).toBeVisible()
  await page.getByRole('button', { name: 'Turn off' }).click()
  await evidence(page, unit, 'US-2-AC3-confirm-password')
  await confirmPassword(page)
  await expect(page.getByRole('button', { name: 'Set up' })).toBeVisible()
})

test('US-2 AC2, AC3: add a passkey, sign in with it, remove it', async ({ page }) => {
  const devtools = await page.context().newCDPSession(page)
  await devtools.send('WebAuthn.enable')
  await devtools.send('WebAuthn.addVirtualAuthenticator', {
    options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true },
  })
  const email = await signIn(page)
  await page.goto('/account')
  await page.getByLabel('Passkey name').fill('Work laptop')
  await page.getByRole('button', { name: 'Add passkey' }).click()
  await confirmPassword(page)
  await expect(page.getByText('Work laptop')).toBeVisible()
  await evidence(page, unit, 'US-2-AC2-passkey-added')

  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.getByRole('button', { name: 'Sign in with a passkey' }).click()
  await expect(page).toHaveURL('/dashboard')
  await expect(page.getByText(email)).toBeVisible()

  await page.goto('/account')
  await page.getByRole('button', { name: 'Remove Work laptop' }).click()
  await confirmPassword(page)
  await expect(page.getByText('Work laptop')).toBeHidden()
})

test('US-3: reset a forgotten password', async ({ page, request }) => {
  const email = await signIn(page)
  await page.context().clearCookies()
  await page.goto('/login')
  await page.getByRole('link', { name: 'Forgot your password?' }).click()
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Send the link' }).click()
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()

  await page.goto(await emailedLink(request, email))
  await page.getByLabel('New password').fill('a-brand-new-one-1')
  await evidence(page, unit, 'US-3-AC1-new-password')
  await page.getByRole('button', { name: 'Save password' }).click()
  await page.getByRole('link', { name: 'Sign in' }).click()
  await submitLogin(page, email)
  await expect(page.getByRole('alert')).toContainText("don't match")
  await submitLogin(page, email, 'a-brand-new-one-1')
  await expect(page).toHaveURL('/dashboard')
})

test('sign-in and account pages fit a phone, and sign-in never leaves the app', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/login?next=//example.com')
  expect(await hasNoSidewaysScroll(page)).toBe(true)
  await evidence(page, unit, 'mobile-sign-in')
  const email = await signIn(page)
  await submitLogin(page, email)
  await expect(page).toHaveURL('/dashboard')
  await page.goto('/account')
  await expect(page.getByRole('heading', { name: 'Passkeys' })).toBeVisible()
  expect(await hasNoSidewaysScroll(page)).toBe(true)
})
