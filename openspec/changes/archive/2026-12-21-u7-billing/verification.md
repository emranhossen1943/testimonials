# Verification — u7-billing

**Date:** 2026-12-21 · **Commit:** `f0ac08d` · **Browser:** Chrome, driven by Playwright (`e2e/`)
**Result:** 5 of 6 criteria pass

## Automated checks
| Check | Result |
|---|---|
| `dotnet build Testimonials.slnx --no-incremental` | 0 errors, 0 warnings |
| `dotnet test Testimonials.slnx` | 98 of 98 pass |
| `npm --prefix client run lint` and `build` | Clean |
| `npm --prefix e2e test` | 30 of 30 pass |
| `openspec validate u7-billing --strict` | Valid |

## Acceptance criteria
Screenshots are in [`docs/evidence/u7-billing/`](../../../../docs/evidence/u7-billing/).

| Criterion | Result | Evidence |
|---|---|---|
| US-11 AC1 Both plans, Upgrade opens Checkout | Pass | `US-11-AC1-billing-free.png`; Checkout is a fake |
| US-11 AC2 Paying with a Stripe test card | Not checked | Needs a Stripe account. Works against a fake Stripe server, `US-11-AC2-payment-received.png` |
| US-11 AC3 Webhook makes the plan Pro | Pass | `BillingTests`, `US-11-AC3-plan-is-pro.png` |
| US-11 AC4 Replay changes nothing | Pass | `BillingTests` |
| US-12 AC1 Renewal date and Manage | Pass | `US-12-AC1-billing-pro.png`; the portal is a fake |
| US-12 AC2 Back to Free, data kept, blocked | Pass | `BillingTests.US12_AC2…`, `US-12-AC2-back-on-free.png` |

## Review findings
| Finding | Outcome |
|---|---|
| An `unpaid` subscription couldn't be managed | Fixed in the page; not covered by a test |
| No test for submissions over the limit after a downgrade | Added |

## Gaps
- **Never run against real Stripe.** The tests use the real Stripe.net library with real signature checks, but a fake server. Follow [`docs/stripe-setup.md`](../../../../docs/stripe-setup.md) once to close this.
- Two Checkout tabs open at once could both be paid. The setup guide names the Stripe setting that prevents it.
