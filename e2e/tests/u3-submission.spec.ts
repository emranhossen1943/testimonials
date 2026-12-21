import { expect, test } from '@playwright/test'
import { evidence, hasNoSidewaysScroll } from '../support/evidence'
import { newSpace, submit } from '../support/spaces'
import { signIn } from '../support/users'

const unit = 'u3-public-submission'

test('US-6: a customer without an account leaves a testimonial', async ({ page, browser }) => {
  await signIn(page)
  const space = await newSpace(page, { jobTitleField: 'Required', companyField: 'Optional', photoField: 'Optional' })

  const customer = await (await browser.newContext()).newPage()
  await customer.goto(`/s/${space.slug}`)
  await expect(customer.getByRole('heading', { name: 'Client Projects' })).toBeVisible()
  await expect(customer.getByText('Pixel Forge')).toBeVisible()
  await expect(customer.getByText('How was working with us?')).toBeVisible()
  await expect(customer.locator('main')).toHaveCSS('background-color', 'rgb(201, 235, 242)')
  await expect(customer.getByLabel('Social link')).toHaveCount(0)
  await evidence(customer, unit, 'US-6-AC1-public-page', true)

  const send = customer.getByRole('button', { name: 'Send testimonial' })
  await send.click() // The browser stops at the first empty required field.
  await expect(customer.getByRole('heading', { name: 'Thank you!' })).toHaveCount(0)

  await customer.locator('label', { hasText: '4 stars' }).click()
  await customer.getByLabel('Your testimonial').fill('Shipped on time, great communication.')
  await customer.getByLabel('Your name').fill('Sara')
  await customer.getByLabel('Your email').fill('sara@acme.example')
  await customer.getByLabel('Job title').fill('   ')
  await customer.getByLabel('Your photo').setInputFiles({ name: 'me.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('this is not a photo') })
  await customer.getByLabel('You may share my testimonial').check()
  await send.click()
  await expect(customer.getByRole('alert')).toContainText('Check the marked fields')
  await expect(customer.getByText('Enter your job title.')).toBeVisible()
  await evidence(customer, unit, 'US-6-AC2-missing-field', true)

  await customer.getByLabel('Job title').fill('CTO')
  await send.click()
  await expect(customer.getByText('Choose a JPG, PNG or WebP image.')).toBeVisible()
  await customer.getByLabel('Your photo').setInputFiles({ name: 'phone.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(5 * 1024 * 1024) })
  await send.click()
  await expect(customer.getByText('Choose a photo of 2 MB or less.')).toBeVisible()
  await customer.getByLabel('Your photo').setInputFiles('../client/public/thank-you.png')
  await send.click()
  await expect(customer.getByRole('heading', { name: 'Thank you!' })).toBeVisible()
  await expect(customer.getByAltText('A rubber duck in a party hat')).toBeVisible()
  await evidence(customer, unit, 'US-6-AC5-thank-you')
})

test('US-6 AC3: no stars when the space does not collect ratings, and the page fits a phone', async ({ page }) => {
  await signIn(page)
  const space = await newSpace(page, { collectRating: false, theme: 'Dark' })
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto(`/s/${space.slug}`)
  await expect(page.getByLabel('Your testimonial')).toBeVisible()
  await expect(page.getByText('Your rating')).toHaveCount(0)
  expect(await hasNoSidewaysScroll(page)).toBe(true)
  await evidence(page, unit, 'US-6-AC3-no-rating-mobile', true)

  await page.goto('/s/no-such-space')
  await expect(page.getByRole('heading', { name: "We can't find this page" })).toBeVisible()
})

test('US-6 AC6: a full space shows a friendly message', async ({ page }) => {
  await signIn(page)
  const space = await newSpace(page, { theme: 'Sunset' })
  for (let batch = 0; batch < 10; batch++) {
    await Promise.all(Array.from({ length: 10 }, (_, i) => submit(page.request, space, `Customer ${batch}${i}`, 'Great work')))
  }
  await page.goto(`/s/${space.slug}`)
  await expect(page.getByText("isn't accepting testimonials right now")).toBeVisible()
  await expect(page.getByRole('button', { name: 'Send testimonial' })).toHaveCount(0)
  await evidence(page, unit, 'US-6-AC6-full')
})
