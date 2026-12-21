import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { billingQuery, openStripe, type Billing, type PlanOption } from '../api/billing'
import { Button, Card, FormError, Loading, PageHeader } from '../components/ui'
import { usePageTitle } from '../usePageTitle'

export function BillingPage() {
  usePageTitle('Billing')
  const { data: billing, error } = useQuery(billingQuery)
  return (
    <>
      <PageHeader title="Billing" intro="Your plan and payment details." />
      {error && <FormError error={error} />}
      {!billing && !error && <Loading />}
      {billing && <Plans billing={billing} />}
    </>
  )
}

function Plans({ billing }: { billing: Billing }) {
  const queryClient = useQueryClient()
  // If Stripe or the server refuses, what this page shows may be out of date.
  const onError = () => void queryClient.invalidateQueries(billingQuery)
  const upgrade = useMutation({ mutationFn: () => openStripe('checkout'), onError })
  const manage = useMutation({ mutationFn: () => openStripe('portal'), onError })

  // Stripe stopped trying to charge the card, but the subscription still exists. Upgrading would add a second one.
  const isUnpaid = billing.plan === 'Free' && ['unpaid', 'paused'].includes(billing.subscriptionStatus ?? '')

  return (
    <div className="space-y-6">
      {!billing.isConfigured && (
        <Notice title="Payments aren't set up yet">
          Nobody can upgrade or manage a subscription until this app is connected to Stripe. If you run it, follow
          docs/stripe-setup.md in the project.
        </Notice>
      )}
      <FormError error={upgrade.error ?? manage.error} />
      {billing.plan === 'Pro' && (
        <Subscription billing={billing}>
          <Button look="secondary" busy={manage.isPending} disabled={!billing.isConfigured} onClick={() => manage.mutate()}>
            Manage subscription
          </Button>
        </Subscription>
      )}
      {isUnpaid && (
        <Card className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Your Pro subscription is on hold</h2>
            <p className="mt-1 text-muted">The last payments didn't go through. Update your card to get Pro back.</p>
          </div>
          <Button look="secondary" busy={manage.isPending} disabled={!billing.isConfigured} onClick={() => manage.mutate()}>
            Manage subscription
          </Button>
        </Card>
      )}
      {billing.plan === 'Free' && billing.subscriptionStatus === 'canceled' && (
        <Notice title="Your Pro subscription has ended">
          Everything you collected is still here. You can add more once you're below the Free limits, or upgrade again.
        </Notice>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {billing.plans.map((plan) => (
          <PlanCard key={plan.name} plan={plan} isCurrent={plan.name === billing.plan}>
            {plan.name === 'Pro' && billing.plan === 'Free' && !isUnpaid && (
              <Button className="w-full" busy={upgrade.isPending} disabled={!billing.isConfigured} onClick={() => upgrade.mutate()}>
                Upgrade to Pro
              </Button>
            )}
          </PlanCard>
        ))}
      </div>
    </div>
  )
}

function Subscription({ billing, children }: { billing: Billing; children: ReactNode }) {
  const date = billing.currentPeriodEnd && new Date(billing.currentPeriodEnd).toLocaleDateString(undefined, { dateStyle: 'long' })
  return (
    <>
      {billing.subscriptionStatus === 'past_due' && (
        <Notice title="Your last payment didn't go through">
          Update your card under Manage subscription to keep Pro. We'll try the payment again.
        </Notice>
      )}
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">You're on Pro</h2>
          {billing.cancelAtPeriodEnd ? (
            <p className="mt-1 text-muted">Pro until {date}. After that you're on Free, and everything you collected stays.</p>
          ) : (
            billing.subscriptionStatus !== 'past_due' && <p className="mt-1 text-muted">Renews on {date}.</p>
          )}
        </div>
        {children}
      </Card>
    </>
  )
}

function PlanCard({ plan, isCurrent, children }: { plan: PlanOption; isCurrent: boolean; children?: ReactNode }) {
  return (
    <section
      aria-label={plan.name}
      className={`flex flex-col rounded-lg border bg-surface p-5 sm:p-6 ${isCurrent ? 'border-brand' : 'border-line'}`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{plan.name}</h2>
        {isCurrent && <span className="rounded-md bg-brand-soft px-2 py-1 text-sm font-semibold text-brand-strong">Your plan</span>}
      </div>
      <p className="mt-3">
        <span className="text-3xl font-semibold">${plan.monthlyPrice}</span>
        {plan.monthlyPrice > 0 && <span className="text-muted"> / month</span>}
      </p>
      <ul className="mt-4 space-y-1">
        <li>{plan.spaceLimit} spaces</li>
        <li>{plan.testimonialLimit.toLocaleString()} testimonials per space</li>
      </ul>
      {children && <div className="mt-auto pt-6">{children}</div>}
    </section>
  )
}

function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="status" className="rounded-lg bg-notice-soft p-5 text-notice">
      <h2 className="font-semibold">{title}</h2>
      <p className="mt-1">{children}</p>
    </div>
  )
}
