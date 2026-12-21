import { usePageTitle } from '../usePageTitle'

export function BillingPage() {
  usePageTitle('Billing')
  return (
    <>
      <h1 className="text-2xl font-semibold">Billing</h1>
      <p className="mt-2 text-muted">Your plan and payment details.</p>
    </>
  )
}
