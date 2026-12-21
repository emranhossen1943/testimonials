import { expect, type APIRequestContext, type Page } from '@playwright/test'

export interface Space {
  id: number
  slug: string
}

/** Creates a space through the API for the signed-in page. */
export async function newSpace(page: Page, settings: object = {}): Promise<Space> {
  const response = await page.request.post('/api/spaces', {
    data: {
      title: 'Client Projects', subtitle: 'Pixel Forge', ask: 'How was working with us?', theme: 'Ocean', collectRating: true,
      jobTitleField: 'Off', companyField: 'Off', socialLinkField: 'Off', photoField: 'Off', ...settings,
    },
  })
  expect(response).toBeOK()
  return response.json()
}

/** Submits a testimonial through the public API. */
export async function submit(request: APIRequestContext, space: Space, name: string, text: string, rating = 5, more: Record<string, string> = {}) {
  const email = `${name.toLowerCase().replaceAll(/\W+/g, '.')}@mail.example`
  const response = await request.post(`/api/public/spaces/${space.slug}/testimonials`, {
    multipart: { text, rating: String(rating), customerName: name, customerEmail: email, ...more },
  })
  expect(response).toBeOK()
}
