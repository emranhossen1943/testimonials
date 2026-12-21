import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { ports } from '../playwright.config'
import { evidence, hasNoSidewaysScroll } from '../support/evidence'
import { signIn } from '../support/users'

const unit = 'u0-foundation'

test('F-4, F-5: the app opens on the dashboard and navigates without reloading', async ({ page }) => {
  await signIn(page)
  await page.goto('/')
  await expect(page).toHaveURL('/dashboard')
  await expect(page.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page')
  await evidence(page, unit, 'F-4-dashboard')

  await page.evaluate(() => Object.assign(window, { stillSamePage: true }))
  for (const name of ['Spaces', 'Billing']) {
    await page.getByRole('link', { name }).click()
    await expect(page).toHaveURL(`/${name.toLowerCase()}`)
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
    await expect(page.getByRole('link', { name })).toHaveAttribute('aria-current', 'page')
  }
  expect(await page.evaluate(() => 'stillSamePage' in window)).toBe(true)
})

test('F-6: a page can be opened directly', async ({ page }) => {
  await signIn(page)
  await page.goto('/billing')
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Billing' })).toBeVisible()
  await expect(page).toHaveTitle('Billing · Testimonials')
})

test('F-7: an unknown address shows a not-found page', async ({ page }) => {
  await signIn(page)
  await page.goto('/no/such/page')
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  await evidence(page, unit, 'F-7-not-found')
  await page.getByRole('link', { name: 'Go to the dashboard' }).click()
  await expect(page).toHaveURL('/dashboard')
})

test('F-8: the menu works on a phone by touch and by keyboard', async ({ page }) => {
  await signIn(page)
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/dashboard')
  expect(await hasNoSidewaysScroll(page)).toBe(true)
  await expect(page.getByRole('link', { name: 'Spaces' })).toBeHidden()

  await page.getByRole('button', { name: 'Open menu' }).click()
  await evidence(page, unit, 'F-8-mobile-menu')
  await page.getByRole('link', { name: 'Spaces' }).click()
  await expect(page).toHaveURL('/spaces')
  await expect(page.getByRole('link', { name: 'Billing' })).toBeHidden()

  await page.getByRole('button', { name: 'Open menu' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('link', { name: 'Billing' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('link', { name: 'Billing' })).toBeHidden()
})

test('F-9, F-10: a notice appears while the API is down and goes away on retry', async ({ page }) => {
  // Serves the same built client behind a gateway that answers 502, as a proxy does when the API isn't running.
  let apiIsUp = false
  const dist = path.resolve('../client/dist')
  const gateway = createServer((request, response) => {
    if (request.url?.startsWith('/api')) {
      response.writeHead(apiIsUp ? 200 : 502, { 'Content-Type': 'application/json' })
      return response.end(apiIsUp ? '{"status":"ok","user":{"email":"maya@example.test"}}' : '')
    }
    const isFile = /\.(js|css|svg)$/.test(request.url ?? '')
    const type = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }[path.extname(request.url ?? '')]
    response.setHeader('Content-Type', type ?? 'text/html')
    response.end(readFileSync(path.join(dist, isFile ? request.url! : 'index.html')))
  })
  await new Promise<void>((resolve) => gateway.listen(ports.clientWithoutApi, resolve))

  try {
    await page.goto(`http://localhost:${ports.clientWithoutApi}/dashboard`)
    await expect(page.getByRole('alert')).toContainText("can't reach the server")
    await evidence(page, unit, 'F-9-api-down')
    await page.getByRole('link', { name: 'Billing' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Billing' })).toBeVisible()

    apiIsUp = true
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.getByRole('alert')).toBeHidden()
  } finally {
    gateway.closeAllConnections()
    gateway.close()
  }
})
