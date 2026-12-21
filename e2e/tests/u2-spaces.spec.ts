import { expect, test, type Page } from '@playwright/test'
import { evidence, hasNoSidewaysScroll } from '../support/evidence'
import { password, signIn } from '../support/users'

const unit = 'u2-spaces'

async function createSpace(page: Page, title: string) {
  await page.goto('/spaces/new')
  await page.getByLabel('Title', { exact: true }).fill(title)
  await page.getByRole('button', { name: 'Create space' }).click()
  await expect(page.getByRole('heading', { name: `${title} is ready` })).toBeVisible()
}

test('US-4: configure a space with a live preview and get its link', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await signIn(page)
  await page.goto('/spaces')
  await page.getByRole('link', { name: 'New space' }).click()

  const preview = page.getByRole('region', { name: 'Preview' })
  await expect(page.getByText('Always required')).toHaveCount(2)
  await page.getByLabel('Title', { exact: true }).fill('Client Projects')
  await page.getByLabel('Subtitle').fill('Pixel Forge')
  await page.getByLabel('Your ask').fill('How was working with us?')
  await expect(preview).toContainText('Client Projects')
  await expect(preview).toContainText('How was working with us?')

  await page.getByRole('checkbox', { name: 'Job title', exact: true }).check()
  await page.getByRole('checkbox', { name: 'Job title is required' }).check()
  await page.getByRole('checkbox', { name: 'Company', exact: true }).check()
  await expect(preview.getByText('Job title', { exact: true })).toBeVisible()
  await expect(preview.getByText('Company (optional)')).toBeVisible()

  await expect(preview.getByText('Your rating')).toBeVisible()
  await page.getByRole('checkbox', { name: 'Star rating' }).uncheck()
  await expect(preview.getByText('Your rating')).toBeHidden()
  await page.getByRole('checkbox', { name: 'Star rating' }).check()

  const backgrounds = new Set<string>()
  for (const theme of ['Light', 'Dark', 'Sunset', 'Ocean']) {
    await page.getByRole('radiogroup', { name: 'Theme' }).getByText(theme).click()
    backgrounds.add(await preview.locator('> div').evaluate((element) => getComputedStyle(element).backgroundColor))
    await evidence(page, unit, `US-4-AC3-theme-${theme.toLowerCase()}`, true)
  }
  expect(backgrounds.size).toBe(4)

  await page.getByRole('button', { name: 'Create space' }).click()
  await expect(page.getByRole('heading', { name: 'Client Projects is ready' })).toBeVisible()
  await page.getByRole('button', { name: 'Copy link' }).click()
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/s\/client-projects(-\d+)?$/)
  await evidence(page, unit, 'US-4-AC4-success')
})

test('US-5: edit, change the link with a warning, and delete with the password', async ({ page }) => {
  await signIn(page)
  await createSpace(page, 'Wedding Cakes')
  await page.goto('/spaces')
  await page.getByRole('link', { name: 'Edit Wedding Cakes' }).click()
  await page.getByLabel('Title', { exact: true }).fill('Party Cakes')
  await page.getByLabel('Public link').fill(`party-${Date.now()}`)
  await expect(page.getByRole('alert')).toContainText('old link will stop working')
  await evidence(page, unit, 'US-5-AC1-change-link')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('heading', { name: 'Party Cakes' })).toBeVisible()

  await page.getByRole('link', { name: 'Edit Party Cakes' }).click()
  await page.getByRole('button', { name: 'Delete space' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete space' }).click()
  const confirm = page.getByRole('dialog', { name: 'Confirm your password' })
  await confirm.getByLabel('Password').fill(password)
  await evidence(page, unit, 'US-5-AC2-confirm-delete')
  await confirm.getByRole('button', { name: 'Confirm' }).click()
  await expect(page.getByRole('heading', { name: 'Create your first space' })).toBeVisible()
})

test('US-5 AC3: a fourth space on Free leads to an upgrade prompt, also on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await signIn(page)
  await page.goto('/spaces/new')
  await expect(page.getByLabel('Title', { exact: true })).toBeVisible()
  expect(await hasNoSidewaysScroll(page)).toBe(true)
  for (const title of ['One Space', 'Two Spaces', 'Three Spaces']) await createSpace(page, title)
  await page.goto('/spaces/new')
  await expect(page.getByRole('alert')).toContainText('Pro gives you 25')
  await expect(page.getByRole('link', { name: 'See Pro' })).toHaveAttribute('href', '/billing')
  await evidence(page, unit, 'US-5-AC3-upgrade-prompt')
  await page.goto('/spaces')
  await expect(page.getByText('3 of 3 used')).toBeVisible()
  expect(await hasNoSidewaysScroll(page)).toBe(true)
})
