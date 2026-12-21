# Design

## Context
The tables and rules are fixed in [data-model.md](../../../../docs/data-model.md) §3.1, §3.2, §3.6 and §5 (Q1, Q11).
There are no Stripe keys in this project, so this unit is tested against fakes. **It hasn't been tried with real Stripe.**
[docs/stripe-setup.md](../../../../docs/stripe-setup.md) has the steps to do that in test mode.

## Goals / Non-Goals
**Goals:** the plan always follows Stripe, whatever the order, number or timing of webhooks; nobody pays twice.
**Non-Goals:** our own card form, showing invoices, a scheduled job that compares us with Stripe.

## Data, endpoints and access checks
**Entities:** `StripeEvent` (new), `AppUser.StripeCustomerId` (new, unique when set), `Subscription` (written for the first
time). **Migration:** `AddBilling`.

| Endpoint | Auth | Check |
|---|---|---|
| `GET /api/billing` → `BillingDto` | Signed in | Own subscription |
| `POST /api/billing/checkout` → `RedirectDto` | Signed in | 409 `already_pro`, 503 `billing_not_configured`, 502 `stripe_unavailable` |
| `POST /api/billing/portal` → `RedirectDto` | Signed in | Own customer; 409 `no_subscription`, 503 and 502 as above |
| `POST /api/stripe/webhook` | Anonymous | Stripe signature; 400 `invalid_signature` |

Plan limits aren't checked here. `PlanLimits` reads the stored status, so new limits apply as soon as it changes.

## Decisions
1. **An event only tells us which customer to look at.** We then ask Stripe for that customer's subscriptions and store the
   current one: one that gives Pro if there is any, otherwise the newest. So order doesn't matter, and a late event for an
   old subscription can't replace a new one. Fetching only the event's own subscription would need extra rules for that.
2. **Fetching and storing happen under a lock per customer.** Otherwise a slow request could store an older answer over a
   newer one. A second lock per event makes repeated deliveries wait, then skip.
3. **An event is logged before it is processed**, so a failure always has a row for its error.
4. **Events for customers we don't know are logged and answered with 200.** The Stripe account may serve other apps, and
   retrying can't help. Our own customers are stored before their first checkout, so they're always known.
5. **The Stripe customer is created under a lock per user**, so two quick clicks share one.
6. **Checkout also asks Stripe whether a subscription exists**, not only our database. That stops a second payment while
   the first webhook is still on its way.
7. **A planned end date counts as canceling.** Newer Stripe accounts set `cancel_at` instead of `cancel_at_period_end` when
   someone cancels in the portal. `CurrentPeriodEnd` then holds that end date.
8. **All three settings are needed before anyone can pay.** Without the webhook secret, people would pay and stay on Free.
9. **The API version of an event may differ from the library's.** We only read the customer id from it, and `stripe listen`
   sends the account's own version.
10. **Tests use the real Stripe.net library.** API tests replace its HTTP handler; browser tests set `Stripe:ApiBase` to a
    small fake server. Requests, parsing and signatures are real; only Stripe's answers are ours.

## Risks / Trade-offs
- [The fakes may differ from real Stripe] → Run the steps in `docs/stripe-setup.md` once before release.
- [The price is shown by us and charged by Stripe] → The setup steps create the price with the same amount.
- [Two checkout tabs open at once could both be paid] → The setup steps turn on Stripe's "one subscription per customer".
- [A webhook that Stripe gives up on after days leaves a wrong plan] → The error is in `StripeEvents`, and resending it from
  Stripe's dashboard fixes it.
- [A database transaction stays open during a call to Stripe] → One customer at a time, with a 20-second timeout.
