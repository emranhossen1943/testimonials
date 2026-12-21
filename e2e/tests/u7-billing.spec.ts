import { expect, test, type Page } from '@playwright/test'
import { evidence, hasNoSidewaysScroll } from '../support/evidence'
import { newSpace, submit } from '../support/spaces'
import { signIn } from '../support/users'

// Payments go to a fake Stripe server (support/fake-stripe.ts), never to Stripe.

const unit = 'u7-billing'

const plan = (page: Page, name: 'Free' | 'Pro') => page.getByRole('region', { name, exact: true })

async function upgrade(page: Page) {
  await page.goto('/billing')
  await page.getByRole('button', { name: 'Upgrade to Pro' }).click()
  await expect(page.getByRole('heading', { name: 'Subscribe to Pro' })).toBeVisible()
  await page.getByRole('button', { name: 'Pay' }).click()
  await expect(page.getByRole('heading', { name: "You're on Pro" })).toBeVisible()
}

test('US-11: upgrade from the space limit to a fourth space', async ({ page }) => {
  await signIn(page)
  for (let i = 0; i < 3; i++) await newSpace(page)
  await page.goto('/spaces/new')
  await page.getByRole('link', { name: 'See Pro' }).click()

  await expect(plan(page, 'Free')).toContainText('Your plan')
  await expect(plan(page, 'Free')).toContainText('$03 spaces100 testimonials per space')
  await expect(plan(page, 'Pro')).toContainText('$9.99 / month25 spaces1,000 testimonials per space')
  await expect(plan(page, 'Pro')).not.toContainText('Your plan')
  await evidence(page, unit, 'US-11-AC1-billing-free')

  // Going back from Checkout without paying changes nothing.
  await page.getByRole('button', { name: 'Upgrade to Pro' }).click()
  await page.getByRole('link', { name: 'Back' }).click()
  await expect(plan(page, 'Free')).toContainText('Your plan')

  await page.getByRole('button', { name: 'Upgrade to Pro' }).click()
  await page.getByRole('button', { name: 'Pay' }).click()
  await expect(page).toHaveURL(/\/billing\/success\?session_id=cs_/)
  await expect(page.getByRole('heading', { name: 'your payment went through' })).toBeVisible()
  await evidence(page, unit, 'US-11-AC2-payment-received')
  await expect(page.getByRole('heading', { name: "You're on Pro" })).toBeVisible()
  await evidence(page, unit, 'US-11-AC3-plan-is-pro')

  await page.getByRole('link', { name: 'New space' }).click()
  await page.getByLabel('Title', { exact: true }).fill('Fourth Space')
  await page.getByRole('button', { name: 'Create space' }).click()
  await expect(page.getByRole('heading', { name: 'Fourth Space is ready' })).toBeVisible()
  await page.goto('/spaces')
  await expect(page.getByText('4 of 25 used')).toBeVisible()

  // US-10 AC4: the dashboard no longer asks Pro users to upgrade.
  await page.goto('/dashboard')
  await expect(page.getByText('4 of 25')).toBeVisible()
  await expect(page.getByRole('complementary', { name: 'Upgrade' })).toHaveCount(0)
})

test('US-12: see the renewal date, cancel, and return to Free with everything kept', async ({ page }) => {
  await signIn(page)
  await upgrade(page)
  const spaces = []
  for (let i = 0; i < 4; i++) spaces.push(await newSpace(page, { title: `Space ${i + 1}` }))
  await submit(page.request, spaces[3], 'Sara', 'Shipped on time, great communication.')

  await page.goto('/billing')
  await expect(plan(page, 'Pro')).toContainText('Your plan')
  await expect(page.getByText(/^Renews on \w+ \d+, \d{4}\.$/)).toBeVisible()
  await evidence(page, unit, 'US-12-AC1-billing-pro')

  await page.getByRole('button', { name: 'Manage subscription' }).click()
  await page.getByRole('button', { name: 'Cancel at the end of the period' }).click()
  await expect(page.getByText(/^Pro until \w+ \d+, \d{4}\./)).toBeVisible()
  await evidence(page, unit, 'US-12-AC1-canceled-but-running')

  await page.getByRole('button', { name: 'Manage subscription' }).click()
  await page.getByRole('button', { name: 'End now' }).click()
  await expect(page.getByText('Your Pro subscription has ended')).toBeVisible()
  await expect(plan(page, 'Free')).toContainText('Your plan')
  await evidence(page, unit, 'US-12-AC2-back-on-free')

  await page.goto('/spaces')
  await expect(page.getByText('4 of 3 used')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Space 4' })).toBeVisible()
  await page.goto('/spaces/new')
  await expect(page.getByRole('link', { name: 'See Pro' })).toBeVisible()
  await evidence(page, unit, 'US-12-AC2-new-space-blocked')
})

test('US-11, US-12: billing fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await signIn(page)
  await page.goto('/billing')
  await expect(plan(page, 'Pro')).toBeVisible()
  expect(await hasNoSidewaysScroll(page)).toBe(true)
  await evidence(page, unit, 'mobile-billing-free', true)

  await upgrade(page)
  expect(await hasNoSidewaysScroll(page)).toBe(true)
  await evidence(page, unit, 'mobile-success')
  await page.getByRole('link', { name: 'Go to Billing' }).click()
  await expect(page.getByRole('button', { name: 'Manage subscription' })).toBeVisible()
  expect(await hasNoSidewaysScroll(page)).toBe(true)
  await evidence(page, unit, 'mobile-billing-pro', true)
})

test('US-11 AC3: opening the success page without paying changes nothing', async ({ page }) => {
  await page.clock.install()
  await signIn(page)
  await page.goto('/billing/success')
  await expect(page).toHaveURL('/billing')

  await page.goto('/billing/success?session_id=cs_made_up')
  await expect(page.getByText('This usually takes a few seconds')).toBeVisible()
  await page.clock.runFor(31_000)
  await expect(page.getByText('taking longer than usual')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Check again' })).toBeVisible()
  await evidence(page, unit, 'US-11-AC3-webhook-is-late')
  expect((await (await page.request.get('/api/plan')).json()).name).toBe('Free')
})

test('US-12 AC1: a failed payment and missing Stripe settings are explained', async ({ page }) => {
  await signIn(page)
  let changes: object = { plan: 'Pro', subscriptionStatus: 'past_due', currentPeriodEnd: '2027-01-21T00:00:00Z' }
  await page.route('**/api/billing', async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, json: { ...(await response.json()), ...changes } })
  })
  await page.goto('/billing')
  await expect(page.getByText("Your last payment didn't go through")).toBeVisible()
  await expect(page.getByRole('button', { name: 'Manage subscription' })).toBeEnabled()
  await evidence(page, unit, 'US-12-AC1-payment-failed')

  changes = { isConfigured: false }
  await page.reload()
  await expect(page.getByText("Payments aren't set up yet")).toBeVisible()
  await expect(page.getByRole('button', { name: 'Upgrade to Pro' })).toBeDisabled()
  await evidence(page, unit, 'US-11-AC1-not-configured')
})
