import { createServer } from 'node:http'
import { expect, test, type Page } from '@playwright/test'
import { ports } from '../playwright.config'
import { curate } from '../support/db'
import { evidence, hasNoSidewaysScroll } from '../support/evidence'
import { newSpace, submit, type Space } from '../support/spaces'
import { signIn } from '../support/users'

const unit = 'u5-embed'
const host = `http://127.0.0.1:${ports.host}`

/** A space with six testimonials: four on the wall of love, one of those hidden, and Sara a favorite. */
async function lovedSpace(page: Page) {
  await signIn(page)
  const space = await newSpace(page, { jobTitleField: 'Optional', companyField: 'Optional', socialLinkField: 'Optional' })
  await submit(page.request, space, 'Sara', 'They understood what we needed before we did. The new site went live a week early and our customers noticed the same day.', 5, { jobTitle: 'CTO', company: 'Acme', socialUrl: 'https://example.com/sara' })
  await submit(page.request, space, 'Tom', 'It was fine.', 3)
  await submit(page.request, space, 'Jon', 'Good, but please keep this private.', 4)
  await submit(page.request, space, 'Priya', 'Clear, friendly and fast.', 5, { company: 'Initech' })
  await submit(page.request, space, 'মায়া রহমান', 'দারুণ কাজ! 🎉\nWe will be back.', 4, { jobTitle: 'Founder' })
  await submit(page.request, space, 'Ken', `Every question got an answer within the hour. ${'We changed our minds twice and nobody sighed. '.repeat(4)}`, 5)
  curate(space, { Sara: { loved: true, favorite: true }, Jon: { loved: true, favorite: true, hidden: true }, Priya: { loved: true }, 'মায়া রহমান': { loved: true }, Ken: { loved: true } })
  return space
}

async function newWidget(page: Page, space: Space, settings: object = {}) {
  const data = { name: 'Homepage grid', layout: 'Masonry', darkMode: false, animation: 'None', backgroundColor: '#f4f6f5', showRating: true, ...settings }
  const response = await page.request.post(`/api/spaces/${space.id}/widgets`, { data })
  expect(response).toBeOK()
  return ((await response.json()) as { id: string }).id
}

test('US-9 AC1, AC2: the preview follows every setting and both snippets can be copied', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await lovedSpace(page)
  await page.goto('/spaces')
  await page.getByRole('link', { name: 'Embed Client Projects' }).click()

  const preview = page.getByRole('region', { name: 'Preview' })
  const cards = preview.getByRole('figure')
  const surface = () => cards.first().evaluate((card) => getComputedStyle(card).backgroundColor)
  await expect(cards).toHaveCount(4)
  await expect(cards.first()).toContainText('Sara')
  await expect(preview).not.toContainText('Tom')
  await expect(preview).not.toContainText('Jon')
  await expect(preview.getByRole('link', { name: 'Sara' })).toHaveAttribute('rel', 'noreferrer nofollow')
  await expect(preview.getByRole('img', { name: '5 out of 5 stars' })).toHaveCount(3)
  await evidence(page, unit, 'US-9-AC1-builder-masonry', true)

  await page.getByLabel('Show star rating').uncheck()
  await expect(preview.getByRole('img', { name: /stars/ })).toHaveCount(0)
  await page.getByLabel('Show star rating').check()

  const lightSurface = await surface()
  await page.getByLabel('Dark mode').check()
  expect(await surface()).not.toBe(lightSurface)

  await page.getByLabel('Background').fill('#3b1d5e')
  await expect(preview.locator('[style*="background"]').first()).toHaveCSS('background-color', 'rgb(59, 29, 94)')

  for (const [option, name] of [['Slide', 'embed-slide'], ['Fade', 'embed-fade'], ['None', 'none']]) {
    await page.getByRole('group', { name: 'Animation' }).getByText(option).click()
    await expect(cards.first()).toHaveCSS('animation-name', name)
  }

  await page.getByRole('group', { name: 'Layout' }).getByText('Carousel').click()
  await expect(preview.getByRole('button', { name: 'Previous testimonial' })).toHaveAttribute('aria-disabled', 'true')
  await preview.getByRole('button', { name: 'Next testimonial' }).click()
  await expect(cards.nth(1)).toBeInViewport({ ratio: 0.99 })
  await preview.getByRole('list').press('ArrowLeft')
  await expect(preview.getByRole('button', { name: 'Previous testimonial' })).toHaveAttribute('aria-disabled', 'true')

  await page.getByLabel('Name').fill('Homepage carousel')
  await page.getByRole('button', { name: 'Create widget' }).click()
  await expect(page.getByRole('list', { name: 'Widgets' })).toContainText('Homepage carousel')
  await evidence(page, unit, 'US-9-AC1-AC2-builder-carousel-dark', true)

  const copied = () => page.evaluate(() => navigator.clipboard.readText())
  const origin = `http://localhost:${ports.client}`
  await page.getByRole('button', { name: 'Copy script' }).click()
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  const script = await copied()
  const id = script.match(/data-widget="([0-9a-f-]{36})"/)![1]
  expect(script).toBe(`<script async src="${origin}/embed.js" data-widget="${id}"></script>`)
  await page.getByRole('button', { name: 'Copy iframe' }).click()
  await expect.poll(copied).toContain(`<iframe src="${origin}/embed/${id}"`)
})

test('US-9 AC3, AC4 and US-8 AC3: the snippets work on another website and follow later changes', async ({ page, context }) => {
  const space = await lovedSpace(page)
  const [first, second, deleted] = [
    await newWidget(page, space),
    await newWidget(page, space, { name: 'Footer', layout: 'Carousel', darkMode: true, backgroundColor: '#10201c', showRating: false }),
    await newWidget(page, space, { name: 'Old' }),
  ]
  expect(await page.request.delete(`/api/spaces/${space.id}/widgets/${deleted}`)).toBeOK()

  const snippet = (id: string) => `<script async src="http://localhost:${ports.client}/embed.js" data-widget="${id}"></script>`
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Pixel Forge</title>
    <body style="font-family: Georgia, serif; max-width: 1000px; margin: 0 auto; padding: 16px">
    <h1>Pixel Forge</h1><p>What our clients say:</p><div id="first">${snippet(first)}</div>
    <p id="between">More from our clients:</p><div id="second">${snippet(second)}</div>
    <div id="deleted">${snippet(deleted)}</div><p id="after">© Pixel Forge</p></body></html>`
  const server = createServer((_, response) => response.setHeader('Content-Type', 'text/html').end(html))
  await new Promise<void>((resolve) => server.listen(ports.host, '127.0.0.1', resolve))

  try {
    const site = await context.newPage()
    const errors: string[] = []
    site.on('pageerror', (error) => errors.push(error.message))
    await site.goto(host)

    const grid = site.frameLocator('#first iframe')
    const carousel = site.frameLocator('#second iframe')
    await expect(grid.getByRole('figure')).toHaveCount(4)
    await expect(grid.getByRole('figure').first()).toContainText('Sara')
    await expect(grid.locator('body')).not.toContainText('Jon')
    await expect(grid.locator('body')).not.toContainText('mail.example')
    await expect(carousel.getByRole('figure')).toHaveCount(4)
    await expect(carousel.getByRole('img', { name: /stars/ })).toHaveCount(0)
    await expect(site.locator('#first iframe')).toHaveAttribute('title', 'Customer testimonials')

    /** A screenshot of the whole page by way of a taller window: Chrome draws frames of other sites wrong in full-page ones. */
    const picture = async (name: string) => {
      const window = site.viewportSize()!
      await site.setViewportSize({ width: window.width, height: await site.evaluate(() => document.documentElement.scrollHeight) })
      await fits('#first')
      await evidence(site, unit, name)
      await site.setViewportSize(window)
    }

    /** The frame is exactly as high as the page in it, so nothing is cut off and nothing scrolls. */
    const fits = async (id: string) => {
      const frame = site.locator(`${id} iframe`)
      const content = site.frameLocator(`${id} iframe`).locator('#root > div')
      await expect.poll(async () => {
        const [outer, inner] = [await frame.boundingBox(), await content.evaluate((element) => element.getBoundingClientRect().height)]
        return inner > 100 && Math.abs(outer!.height - inner) < 2
      }).toBe(true)
      expect(await content.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      return (await frame.boundingBox())!.height
    }
    const wide = await fits('#first')
    await fits('#second')
    await picture('US-9-AC3-other-website')

    await site.setViewportSize({ width: 375, height: 812 })
    await expect.poll(() => fits('#first')).toBeGreaterThan(wide)
    await fits('#second')
    expect(await hasNoSidewaysScroll(site)).toBe(true)
    await picture('US-9-AC3-other-website-mobile')
    await site.setViewportSize({ width: 1280, height: 720 })
    await expect.poll(() => fits('#first')).toBe(wide) // It shrinks again.

    // The deleted widget takes no room and breaks nothing.
    await expect(site.locator('#deleted iframe')).toHaveCSS('height', '0px')
    await expect(site.getByText('© Pixel Forge')).toBeVisible()
    expect(errors).toEqual([])

    // Someone who can guess our message can't resize the frame from the host page.
    await site.evaluate(() => {
      const delivered = new Promise((resolve) => window.addEventListener('message', resolve, { once: true }))
      window.postMessage({ type: 'testimonials:height', height: 5 }, '*')
      return delivered.then(() => undefined)
    })
    await fits('#first')

    await page.goto(`/spaces/${space.id}/embed`)
    await page.getByRole('button', { name: 'Edit Homepage grid' }).click()
    await page.getByLabel('Dark mode').check()
    await page.getByLabel('Background').fill('#fde3cf')
    await page.getByRole('group', { name: 'Layout' }).getByText('Carousel').click()
    await expect(page.getByText("don't show these changes until you save")).toBeVisible()
    await page.getByRole('button', { name: 'Save changes' }).click()
    await expect(page.getByText('Saved.')).toBeVisible()

    await site.reload() // The same page with the same snippet.
    await expect(grid.getByRole('button', { name: 'Next testimonial' })).toBeVisible()
    await expect(grid.locator('body')).toHaveCSS('background-color', 'rgb(253, 227, 207)')
    await fits('#first')
    await picture('US-9-AC4-after-change')
  } finally {
    server.close()
  }
})

test('US-9: the builder explains an empty wall of love, deletes widgets and fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await signIn(page)
  const space = await newSpace(page)
  await page.goto(`/spaces/${space.id}/embed`)
  await expect(page.getByRole('heading', { name: 'Your wall of love is empty' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Copy script' })).toHaveCount(0) // Nothing to copy before saving.

  await page.getByLabel('Name').fill('Homepage grid')
  await page.getByRole('button', { name: 'Create widget' }).click()
  await expect(page.getByRole('button', { name: 'Copy script' })).toBeVisible()
  expect(await hasNoSidewaysScroll(page)).toBe(true)
  await evidence(page, unit, 'US-9-builder-empty-mobile', true)

  await page.getByRole('button', { name: 'Delete Homepage grid' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete widget' }).click()
  await expect(page.getByRole('list', { name: 'Widgets' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Create widget' })).toBeVisible()
})

test('US-9: without motion the cards are there at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const space = await lovedSpace(page)
  await page.goto(`/embed/${await newWidget(page, space, { animation: 'Slide', layout: 'Carousel' })}`)
  await expect(page.getByRole('figure').first()).toBeVisible()
  await expect(page.getByRole('figure').first()).toHaveCSS('animation-name', 'none')
  await page.goto(`/embed/${crypto.randomUUID()}`)
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(page.locator('body')).toHaveText('')
})
