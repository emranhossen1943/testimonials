// A FAKE of Stripe for the browser tests. It never talks to Stripe and no money is involved.
// It answers the few API requests the app makes, shows a stand-in for the Checkout and portal pages,
// and sends webhooks signed the way Stripe signs them. Playwright starts it (see playwright.config.ts).
import { createHmac, randomUUID } from 'node:crypto'
import { createServer, type IncomingMessage } from 'node:http'

const { PORT, WEBHOOK_URL, WEBHOOK_SECRET } = process.env
const self = `http://localhost:${PORT}`

interface Subscription {
  id: string
  object: 'subscription'
  customer: string
  status: string
  created: number
  cancel_at_period_end: boolean
  cancel_at: number | null
  items: { object: 'list'; has_more: false; data: { id: string; object: 'subscription_item'; current_period_end: number }[] }
}

const subscriptions: Subscription[] = []
const checkouts = new Map<string, { customer: string; successUrl: string; cancelUrl: string }>()
const portals = new Map<string, { customer: string; returnUrl: string }>()

const newId = (prefix: string) => `${prefix}_fake_${randomUUID().replaceAll('-', '')}`
const now = () => Math.floor(Date.now() / 1000)

function subscribe(customer: string) {
  const subscription: Subscription = {
    id: newId('sub'), object: 'subscription', customer, status: 'active', created: now(), cancel_at_period_end: false, cancel_at: null,
    items: { object: 'list', has_more: false, data: [{ id: newId('si'), object: 'subscription_item', current_period_end: now() + 30 * 24 * 3600 }] },
  }
  subscriptions.push(subscription)
  return subscription
}

async function sendWebhook(type: string, object: object) {
  const body = JSON.stringify({ id: newId('evt'), object: 'event', type, created: now(), data: { object } })
  const time = now()
  const signature = createHmac('sha256', WEBHOOK_SECRET!).update(`${time}.${body}`).digest('hex')
  const response = await fetch(WEBHOOK_URL!, {
    method: 'POST', body, headers: { 'Content-Type': 'application/json', 'Stripe-Signature': `t=${time},v1=${signature}` },
  })
  if (!response.ok) console.error(`The app answered ${response.status} to ${type}.`)
}

const page = (title: string, content: string) => `<!doctype html><html lang="en"><title>${title}</title>
<body style="font: 18px sans-serif; max-width: 32rem; margin: 4rem auto; padding: 0 1rem">
<p><strong>Fake Stripe, for tests only.</strong> No card is needed and nothing is charged.</p><h1>${title}</h1>${content}</body></html>`
const button = (action: string, label: string) => `<form method="post" action="${action}"><p><button style="font: inherit">${label}</button></p></form>`

async function readForm(request: IncomingMessage) {
  let body = ''
  for await (const chunk of request) body += String(chunk)
  return new URLSearchParams(body)
}

createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', self)
  const [, area, id, action] = url.pathname.split('/')
  const form = await readForm(request)
  const json = (body: object, status = 200) => response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body))
  const html = (title: string, content: string) => response.writeHead(200, { 'Content-Type': 'text/html' }).end(page(title, content))
  const redirect = (to: string) => response.writeHead(303, { Location: to }).end()

  switch (`${request.method} ${url.pathname}`) {
    case 'GET /':
      return html('Fake Stripe is running', '')
    case 'POST /v1/customers':
      return json({ id: newId('cus'), object: 'customer' })
    case 'POST /v1/checkout/sessions': {
      const session = newId('cs')
      checkouts.set(session, { customer: form.get('customer')!, successUrl: form.get('success_url')!, cancelUrl: form.get('cancel_url')! })
      return json({ id: session, object: 'checkout.session', url: `${self}/pay/${session}` })
    }
    case 'POST /v1/billing_portal/sessions': {
      const session = newId('bps')
      portals.set(session, { customer: form.get('customer')!, returnUrl: form.get('return_url')! })
      return json({ id: session, object: 'billing_portal.session', url: `${self}/portal/${session}` })
    }
    case 'GET /v1/subscriptions': {
      const data = subscriptions.filter((s) => s.customer === url.searchParams.get('customer')).reverse()
      return json({ object: 'list', has_more: false, data })
    }
  }

  const checkout = area === 'pay' ? checkouts.get(id) : undefined
  if (checkout) {
    if (request.method === 'GET') {
      return html('Subscribe to Pro', `<p>$9.99 per month</p>${button(url.pathname, 'Pay')}<a href="${checkout.cancelUrl}">Back</a>`)
    }
    const subscription = subscribe(checkout.customer)
    redirect(checkout.successUrl.replace('{CHECKOUT_SESSION_ID}', id))
    // As with real Stripe, the customer is usually back before the webhooks arrive.
    setTimeout(() => {
      void sendWebhook('customer.subscription.created', subscription)
      void sendWebhook('checkout.session.completed', { id, object: 'checkout.session', customer: checkout.customer, subscription: subscription.id })
    }, 1500)
    return
  }

  const portal = area === 'portal' ? portals.get(id) : undefined
  if (portal) {
    const subscription = subscriptions.findLast((s) => s.customer === portal.customer)!
    if (request.method === 'GET') {
      return html('Manage your subscription',
        `${button(`${url.pathname}/cancel`, 'Cancel at the end of the period')}${button(`${url.pathname}/end`, 'End now')}<a href="${portal.returnUrl}">Back</a>`)
    }
    if (action === 'end') {
      subscription.status = 'canceled'
      await sendWebhook('customer.subscription.deleted', subscription)
    } else {
      subscription.cancel_at = subscription.items.data[0].current_period_end
      await sendWebhook('customer.subscription.updated', subscription)
    }
    return redirect(portal.returnUrl)
  }

  json({ error: { message: `The fake doesn't know ${request.method} ${url.pathname}.` } }, 404)
}).listen(Number(PORT))
