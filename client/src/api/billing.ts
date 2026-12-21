import { queryOptions } from '@tanstack/react-query'
import { api } from './client'

export interface PlanOption {
  name: 'Free' | 'Pro'
  /** In US dollars. */
  monthlyPrice: number
  spaceLimit: number
  testimonialLimit: number
}

export interface Billing {
  plan: PlanOption['name']
  plans: PlanOption[]
  /** False while the server has no Stripe settings. */
  isConfigured: boolean
  /** Stripe's own word, such as `active`, `past_due` or `canceled`. Null if there never was a subscription. */
  subscriptionStatus: string | null
  /** The renewal date, or the end of Pro if `cancelAtPeriodEnd`. */
  currentPeriodEnd: string | null
  cancelAtPeriodEnd: boolean
}

export const billingQuery = queryOptions({ queryKey: ['billing'], queryFn: () => api<Billing>('/api/billing') })

/** Sends the browser to a page at Stripe: Checkout to upgrade, or the portal to manage a subscription. */
export async function openStripe(page: 'checkout' | 'portal') {
  const { url } = await api<{ url: string }>(`/api/billing/${page}`, 'POST')
  window.location.assign(url)
}
