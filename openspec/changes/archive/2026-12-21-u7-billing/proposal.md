# Proposal

**Unit:** U7 Billing · **Covers:** FR-7.1 to FR-7.6, US-11, US-12
([requirements](../../../../aidlc-docs/inception/requirements.md), [stories](../../../../aidlc-docs/inception/user-stories.md))

## Why

Owners who outgrow the Free limits have no way to get more. This unit lets them pay for Pro and manage it themselves.

## What Changes

- A billing page with both plans side by side, the current one marked, and an Upgrade button.
- Payment on Stripe Checkout, then a success page that waits until the plan has really changed.
- A webhook endpoint that keeps our copy of the subscription equal to Stripe's. It is the only thing that changes a plan.
- For Pro: the renewal or end date, a warning when a payment failed, and a link to Stripe's customer portal.
- A plain message, instead of an error, while the Stripe keys aren't set.

### Out of scope
- Annual billing, more paid plans, coupons, trials, tax settings and invoices in the app (the portal shows them).

## Capabilities

### New Capabilities
- `billing`: paying for Pro, managing the subscription, and keeping the plan in line with Stripe.

### Modified Capabilities

None.

## Impact
- **API:** `Billing/`, migration `AddBilling`. `PlanLimits` stays the only place that decides the plan.
- **Client:** billing page and `/billing/success`.
- **Setup:** three Stripe settings in user secrets, described in [docs/stripe-setup.md](../../../../docs/stripe-setup.md).
