# Tasks

## 1. API
- [x] 1.1 Add `StripeEvent` and `AppUser.StripeCustomerId` with migration `AddBilling`; verify it applies in the tests
- [x] 1.2 Add billing details, checkout and portal; verify one customer per owner, already Pro, not configured and
  anonymous with tests
- [x] 1.3 Add the webhook; verify signature, replay, order, retry, resubscribing and the end of a subscription with tests

## 2. Client
- [x] 2.1 Add the billing page for Free, Pro, canceling, failed payment and not configured
- [x] 2.2 Add the success page that waits for the webhook

## 3. Browser tests and setup
- [x] 3.1 Add a fake Stripe server for tests; verify US-11 and US-12 in the browser, on desktop and at 375 px
- [x] 3.2 Write `docs/stripe-setup.md` for real test mode

## 4. Verification
- [ ] 4.1 Full build, lint, API and browser tests; verify `verification.md` covers US-11 and US-12
