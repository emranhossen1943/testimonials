import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { billingQuery } from '../api/billing'
import { planQuery } from '../api/spaces'
import { buttonClass } from '../components/styles'
import { Button, Card } from '../components/ui'
import { usePageTitle } from '../usePageTitle'

const pollEvery = 1_500
const giveUpAfter = 30_000

/** Where Stripe Checkout returns to. The plan changes when Stripe's webhook arrives, so this page only watches. */
export function BillingSuccessPage() {
  usePageTitle('Payment received')
  const [searchParams] = useSearchParams()
  const queryClient = useQueryClient()
  const [isWaiting, setIsWaiting] = useState(true)
  const { data: billing } = useQuery({
    ...billingQuery,
    refetchInterval: ({ state }) => isWaiting && state.data?.plan !== 'Pro' && pollEvery,
  })
  const isPro = billing?.plan === 'Pro'

  useEffect(() => {
    if (!isWaiting) return
    const timer = setTimeout(() => setIsWaiting(false), giveUpAfter)
    return () => clearTimeout(timer)
  }, [isWaiting])

  useEffect(() => {
    if (isPro) void queryClient.invalidateQueries(planQuery) // The limits have changed.
  }, [isPro, queryClient])

  // Stripe always adds this, so without it nobody has just paid.
  if (!searchParams.has('session_id')) return <Navigate to="/billing" replace />

  return (
    <Card className="mx-auto max-w-xl py-10 text-center">
      <div role="status">
        <h1 className="text-2xl font-semibold">{isPro ? "You're on Pro" : 'Thank you, your payment went through'}</h1>
        <p className="mt-2 text-muted">
          {isPro
            ? 'Your payment went through and your new limits are ready to use.'
            : isWaiting
              ? 'Switching your plan to Pro. This usually takes a few seconds…'
              : "Switching your plan is taking longer than usual. You don't need to pay again: you'll be on Pro as soon as Stripe confirms your payment to us."}
        </p>
      </div>
      {(isPro || !isWaiting) && (
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {isPro ? <Link to="/spaces/new" className={buttonClass()}>New space</Link> : <Button onClick={() => setIsWaiting(true)}>Check again</Button>}
          <Link to="/billing" className={buttonClass('secondary')}>Go to Billing</Link>
        </div>
      )}
    </Card>
  )
}
