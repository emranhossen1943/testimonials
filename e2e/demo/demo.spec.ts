import { execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { databaseName, ports } from '../playwright.config'
import { emailedLink, newEmail, password } from '../support/users'

/** Shows what is happening at the bottom of the screen, and waits long enough to read it. */
async function say(page: Page, text: string, seconds = 3.5) {
  await page.evaluate((caption) => {
    const id = 'demo-caption'
    const bar = document.getElementById(id) ?? document.body.appendChild(Object.assign(document.createElement('div'), { id }))
    bar.textContent = caption
    bar.style.cssText =
      'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:9999;max-width:80%;padding:12px 22px;border-radius:8px;background:#17211e;color:#fff;font:600 19px "Segoe UI",sans-serif;pointer-events:none'
  }, text)
  await page.waitForTimeout(seconds * 1000)
}

const type = (field: Locator, text: string) => field.pressSequentially(text, { delay: 35 })

test('demo', async ({ page, request }) => {
  // The sample accounts, for the part with a busier dashboard.
  execFileSync('dotnet', ['run', '--project', '../src/Testimonials.Api', '--artifacts-path', '../artifacts/e2e', '--no-build', '--no-launch-profile', '--', 'seed-demo'], {
    env: { ...process.env, ASPNETCORE_ENVIRONMENT: 'Development', ConnectionStrings__Default: `Server=(localdb)\\MSSQLLocalDB;Database=${databaseName};Trusted_Connection=True` },
  })
  const email = newEmail()

  await page.goto('/register')
  await say(page, '1. Anyone can create an account')
  await type(page.getByLabel('Email'), email)
  await type(page.getByLabel('Password'), password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await say(page, 'The email has to be confirmed first')
  await page.goto(await emailedLink(request, email))
  await say(page, 'This is the link from the email', 2.5)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Confirm email' }).click()
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  await say(page, 'An empty dashboard, with a banner to upgrade')

  await page.getByRole('link', { name: 'Create a space' }).click()
  await say(page, '2. A space is one page that asks customers for a testimonial')
  await type(page.getByLabel('Title', { exact: true }), 'Garden Design')
  await type(page.getByLabel('Subtitle'), 'Green Corner Studio')
  await page.getByLabel('Your ask').fill('')
  await type(page.getByLabel('Your ask'), 'How do you like your new garden?')
  await page.getByRole('checkbox', { name: 'Job title', exact: true }).scrollIntoViewIfNeeded()
  await say(page, 'Name and email are always asked. Other fields are optional or required.')
  await page.getByRole('checkbox', { name: 'Company', exact: true }).check()
  await page.getByRole('checkbox', { name: 'Profile photo', exact: true }).check()
  await page.getByRole('radiogroup', { name: 'Theme' }).scrollIntoViewIfNeeded()
  for (const theme of ['Dark', 'Sunset', 'Ocean']) {
    await page.getByRole('radiogroup', { name: 'Theme' }).getByText(theme).click()
    await say(page, 'Four themes, with a live preview', 1.3)
  }
  await page.getByRole('button', { name: 'Create space' }).click()
  await expect(page.getByRole('heading', { name: 'Garden Design is ready' })).toBeVisible()
  await say(page, 'The space is ready, with a public link to share')

  const link = (await page.getByRole('link', { name: 'Open the page' }).getAttribute('href'))!
  await page.goto(link)
  await say(page, '3. This is what customers see. They need no account.')
  await page.locator('label', { hasText: '5 stars' }).click()
  await type(page.getByLabel('Your testimonial'), 'We have breakfast outside every day now. The whole street asks who did it!')
  await type(page.getByLabel('Your name'), 'Nora Lind')
  await page.getByLabel('Your email').fill('nora@mail.example')
  await page.getByLabel('You may share my testimonial').scrollIntoViewIfNeeded()
  await page.getByLabel('You may share my testimonial').check()
  await say(page, 'They decide whether it may be shared on social media', 2.5)
  await page.getByRole('button', { name: 'Send testimonial' }).click()
  await expect(page.getByRole('heading', { name: 'Thank you!' })).toBeVisible()
  await say(page, 'And they get a dancing duck', 5)

  const slug = new URL(link).pathname.split('/').pop()
  for (const [name, text, rating] of [['Paul Weber', 'Neat work and a fair price.', '4'], ['Spam Bot', 'BUY CHEAP WATCHES', '1'], ['Ines Costa', 'They planned around our old apple tree instead of cutting it down.', '5']]) {
    const sent = await page.request.post(`/api/public/spaces/${slug}/testimonials`, { multipart: { text, rating, customerName: name, customerEmail: `${name.split(' ')[0].toLowerCase()}@mail.example` } })
    expect(sent).toBeOK()
  }

  await page.goto('/spaces')
  await page.getByRole('link', { name: 'Inbox of Garden Design' }).click()
  await say(page, '4. Everything arrives in the inbox (three more came in meanwhile)')
  const card = (name: string) => page.getByRole('article', { name: `Testimonial from ${name}` })
  await card('Nora Lind').getByRole('button', { name: 'Favorite' }).click()
  await say(page, 'The star keeps a favorite on top')
  for (const name of ['Nora Lind', 'Ines Costa', 'Paul Weber']) {
    const heart = card(name).getByRole('button', { name: 'Wall of love' })
    await heart.click()
    await expect(heart).toHaveAttribute('aria-pressed', 'true')
  }
  await say(page, 'The heart puts testimonials on the wall of love')
  await card('Spam Bot').getByRole('button', { name: 'More actions' }).click()
  await say(page, 'More actions: edit, hide or delete', 2.5)
  await page.getByRole('menuitem', { name: 'Delete' }).click()
  await page.waitForTimeout(1200)
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(card('Spam Bot')).toHaveCount(0)

  await page.getByRole('link', { name: 'Spaces', exact: true }).click()
  await page.getByRole('link', { name: 'Embed Garden Design' }).click()
  await say(page, '5. The embed builder shows the wall of love as visitors will see it')
  await page.getByRole('group', { name: 'Layout' }).getByText('Carousel').click()
  await say(page, 'Masonry or carousel', 2)
  await page.getByLabel('Dark mode').check()
  await page.getByLabel('Background').fill('#12332b')
  await say(page, 'Dark mode, animation, background colour and ratings', 2.5)
  await page.getByLabel('Name').fill('Homepage')
  await page.getByRole('button', { name: 'Create widget' }).click()
  const copyScript = page.getByRole('button', { name: 'Copy script' })
  await copyScript.scrollIntoViewIfNeeded()
  await say(page, 'One line of code puts it on any website')

  const snippet = (await page.locator('main').innerText()).match(/<script[^>]*><\/script>/)![0]
  const site = createServer((_, response) => response.setHeader('Content-Type', 'text/html').end(
    `<!doctype html><meta charset="utf-8"><title>Green Corner Studio</title><body style="font:18px Georgia,serif;max-width:900px;margin:40px auto;color:#223">
     <h1>Green Corner Studio</h1><p>We design small gardens for people who like to sit in them.</p><h2>What our customers say</h2>${snippet}<p>Call us on Monday.</p></body>`))
  await new Promise<void>((resolve) => site.listen(ports.host, '127.0.0.1', resolve))
  try {
    await page.goto(`http://127.0.0.1:${ports.host}`)
    await expect(page.frameLocator('iframe').getByRole('figure').first()).toBeVisible()
    await say(page, 'Here it is on a completely different website')
    await page.frameLocator('iframe').getByRole('button', { name: 'Next testimonial' }).click()
    await page.waitForTimeout(2000)
  } finally {
    site.closeAllConnections()
    site.close()
  }

  await page.goto('/billing')
  await say(page, '6. Free allows 3 spaces, Pro 25')
  await page.getByRole('button', { name: 'Upgrade to Pro' }).click()
  await expect(page.getByRole('button', { name: 'Pay' })).toBeVisible()
  await say(page, 'The upgrade uses Stripe Checkout. This recording uses a fake Stripe server.', 4.5)
  await page.getByRole('button', { name: 'Pay' }).click()
  await expect(page.getByRole('heading', { name: "You're on Pro" })).toBeVisible()
  await say(page, 'The plan changes when the signed webhook arrives')

  await page.goto('/account')
  await say(page, '7. Two-factor sign-in, passkeys, and password confirmation')
  await page.getByRole('button', { name: 'Set up' }).click()
  await say(page, 'Scan the code with an authenticator app')

  await page.request.post('/api/auth/logout')
  expect(await page.request.post('/api/auth/login', { data: { email: 'bilal@pixelforge.example', password: 'demo-password-1' } })).toBeOK()
  await page.goto('/dashboard')
  await say(page, '8. The dashboard of a busier account')
  await page.getByRole('button', { name: '90 days' }).click()
  await say(page, 'Testimonials over time, per day, week or month')
  await page.getByRole('button', { name: 'Month', exact: true }).click()
  await say(page, 'Thank you for watching!', 3)
})
