import { expect, test } from '@playwright/test'
import { evidence, hasNoSidewaysScroll } from '../support/evidence'
import { newSpace, submit } from '../support/spaces'
import { signIn } from '../support/users'

const unit = 'u6-dashboard'

test('US-10: counters, chart filters, usage and the upgrade banner', async ({ page }) => {
  await signIn(page)
  await page.goto('/dashboard')
  await expect(page.getByRole('heading', { name: 'Collect your first testimonial' })).toBeVisible()

  const cakes = await newSpace(page, { title: 'Wedding Cakes' })
  const classes = await newSpace(page, { title: 'Baking Classes', collectRating: false })
  await submit(page.request, cakes, 'Maya', 'Guests are still talking about it!', 5)
  await submit(page.request, cakes, 'Omar', 'Beautiful cake.', 4)
  await submit(page.request, classes, 'Maya', 'Finally nailed sourdough.')

  await page.goto('/dashboard')
  const counter = (label: string) => page.locator('dl > div').filter({ hasText: label }).locator('dd')
  await expect(counter('Testimonials')).toHaveText('3')
  await expect(counter('Customers')).toHaveText('2')
  await expect(counter('Average rating')).toHaveText('4.5')
  await expect(counter('On the wall of love')).toHaveText('0')
  await expect(counter('Spaces')).toHaveText('2 of 3')
  await expect(page.getByText('2 of 100')).toBeVisible()

  const upgrade = page.getByRole('complementary', { name: 'Upgrade' })
  await expect(upgrade.getByRole('link', { name: 'Upgrade to Pro' })).toHaveAttribute('href', '/billing')

  await page.getByText('Show as a table').click()
  const rows = page.locator('tbody tr')
  await expect(rows).toHaveCount(30)
  await expect(rows.last()).toContainText('3') // Today, in this browser's time zone.
  await page.getByText('Show as a table').click()
  await evidence(page, unit, 'US-10-dashboard', true)
  await page.getByText('Show as a table').click()
  await page.getByRole('button', { name: '7 days' }).click()
  await expect(rows).toHaveCount(7)
  await page.getByRole('button', { name: '90 days' }).click()
  await expect(rows.first()).toContainText('Week of')
  await page.getByRole('button', { name: 'All time' }).click()
  await expect(rows).toHaveCount(1)
  await page.getByRole('button', { name: 'Day', exact: true }).click()
  await expect(rows.last()).toContainText('3')

  await page.getByRole('combobox', { name: 'Space' }).selectOption('Baking Classes')
  await expect(counter('Testimonials')).toHaveText('1')
  await expect(counter('Average rating')).toHaveText('–')
})

test('US-10: the dashboard fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await signIn(page)
  const space = await newSpace(page, { title: 'Wedding Cakes' })
  await submit(page.request, space, 'Maya', 'Guests are still talking about it!', 5)
  await page.goto('/dashboard')
  await expect(page.getByText('Show as a table')).toBeVisible()
  expect(await hasNoSidewaysScroll(page)).toBe(true)
  await evidence(page, unit, 'mobile-dashboard', true)
})
