import { randomUUID } from 'node:crypto'
import { expect, type APIRequestContext, type Page } from '@playwright/test'
import { ports } from '../playwright.config'

export const password = 'correct-horse-7'
export const newEmail = () => `${randomUUID().slice(0, 13)}@example.test`

const api = `http://localhost:${ports.api}`

/** The link in the latest email to this address, from the development mailbox. */
export async function emailedLink(request: APIRequestContext, to: string) {
  const emails: { body: string }[] = await (await request.get(`${api}/api/dev/emails?to=${to}`)).json()
  return emails[0].body.match(/https?:\/\/\S+\?\S+/)![0]
}

/** Creates a confirmed account through the API and signs this page in. */
export async function signIn(page: Page, email = newEmail()) {
  const post = async (path: string, data: object) => expect(await page.request.post(path, { data })).toBeOK()
  await post('/api/auth/register', { email, password })
  const link = Object.fromEntries(new URL(await emailedLink(page.request, email)).searchParams)
  await post('/api/auth/confirm-email', { ...link, password }) // Also signs in.
  return email
}
