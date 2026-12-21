import { expect, test } from '@playwright/test'
import { evidence, hasNoSidewaysScroll } from '../support/evidence'
import { newSpace, submit } from '../support/spaces'
import { signIn } from '../support/users'

const unit = 'u4-inbox'

test('US-7, US-8: read, star, heart, hide, edit and delete', async ({ page }) => {
  await signIn(page)
  const space = await newSpace(page, { jobTitleField: 'Optional', companyField: 'Optional', socialLinkField: 'Optional' })
  await submit(page.request, space, 'Sara', 'Shipped on time, great communication.', 5, { jobTitle: 'CTO', company: 'Acme', socialUrl: 'https://example.com/sara', consentToShare: 'true' })
  await submit(page.request, space, 'Tom', 'Good work. <script>alert(1)</script>', 3)
  await submit(page.request, space, 'Priya', 'They understod our business.', 4)

  await page.goto('/spaces')
  await page.getByRole('link', { name: 'Inbox of Client Projects' }).click()
  const cards = page.getByRole('article')
  await expect(cards).toHaveCount(3)
  const sara = page.getByRole('article', { name: 'Testimonial from Sara' })
  await expect(sara).toContainText('CTO, Acme')
  await expect(sara).toContainText('sara@mail.example')
  await expect(sara).toContainText('May be shared on social media')
  await expect(sara.getByRole('img', { name: '5 out of 5 stars' })).toBeVisible()
  await expect(page.getByText('<script>alert(1)</script>')).toBeVisible() // Shown as text, not run.
  await expect(cards.first()).toContainText('Priya')

  await sara.getByRole('button', { name: 'Favorite' }).click()
  await expect(cards.first()).toContainText('Sara')
  await sara.getByRole('button', { name: 'Wall of love' }).click()
  await expect(sara.getByRole('button', { name: 'Wall of love' })).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(sara.getByRole('button', { name: 'Favorite' })).toHaveAttribute('aria-pressed', 'true')
  await expect(sara.getByRole('button', { name: 'Wall of love' })).toHaveAttribute('aria-pressed', 'true')
  await evidence(page, unit, 'US-7-inbox', true)

  const priya = page.getByRole('article', { name: 'Testimonial from Priya' })
  await priya.getByRole('button', { name: 'More actions' }).click()
  await evidence(page, unit, 'US-8-AC2-menu', true)
  await page.getByRole('menuitem', { name: 'Edit' }).click()
  await page.getByRole('dialog').getByLabel('Text').fill('They understood our business.')
  await page.getByRole('dialog').getByLabel('Rating').selectOption('5')
  await evidence(page, unit, 'US-8-AC2-edit')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(priya).toContainText('They understood our business.')
  await expect(priya.getByRole('img', { name: '5 out of 5 stars' })).toBeVisible()

  await sara.getByRole('button', { name: 'More actions' }).click()
  await page.getByRole('menuitem', { name: 'Hide from public' }).click()
  await expect(sara).toContainText('Hidden from public')
  await page.getByRole('button', { name: 'Hidden', exact: true }).click()
  await expect(cards).toHaveCount(1)
  await sara.getByRole('button', { name: 'More actions' }).click()
  await page.getByRole('menuitem', { name: 'Show to public again' }).click()
  await expect(page.getByText('Nothing here')).toBeVisible()
  await page.getByRole('button', { name: 'Wall of love', exact: true }).first().click()
  await expect(sara).toBeVisible() // The heart survived hiding.

  await page.getByRole('button', { name: 'All', exact: true }).click()
  await page.getByRole('article', { name: 'Testimonial from Tom' }).getByRole('button', { name: 'More actions' }).click()
  await page.getByRole('menuitem', { name: 'Delete' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(cards).toHaveCount(2)
})

test('US-7: long inboxes load in steps, and the inbox works on a phone and by keyboard', async ({ page }) => {
  await signIn(page)
  const space = await newSpace(page)
  await Promise.all(Array.from({ length: 23 }, (_, i) => submit(page.request, space, `Customer ${i}`, 'Great work')))
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto(`/spaces/${space.id}/inbox`)
  await expect(page.getByRole('article')).toHaveCount(20)
  expect(await hasNoSidewaysScroll(page)).toBe(true)
  await evidence(page, unit, 'mobile-inbox')
  await page.getByRole('button', { name: 'Show more' }).click()
  await expect(page.getByRole('article')).toHaveCount(23)

  await page.getByRole('button', { name: 'More actions' }).first().focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toHaveCount(0)
})
