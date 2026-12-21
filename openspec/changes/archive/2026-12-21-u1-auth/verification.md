# Verification — u1-auth

**Date:** 2026-12-21 · **Commit:** `f0ac08d` · **Browser:** Chrome, driven by Playwright (`e2e/`)
**Result:** 9 of 9 criteria pass

## Automated checks
| Check | Result |
|---|---|
| `dotnet build Testimonials.slnx --no-incremental` | 0 errors, 0 warnings |
| `dotnet test Testimonials.slnx` | 98 of 98 pass |
| `npm --prefix client run lint` and `build` | Clean |
| `npm --prefix e2e test` | 30 of 30 pass |
| `openspec validate u1-auth --strict` | Valid |

## Acceptance criteria
Screenshots are in [`docs/evidence/u1-auth/`](../../../../docs/evidence/u1-auth/).

| Criterion | Result | Evidence |
|---|---|---|
| US-1 AC1 Registering sends a link | Pass | `AuthTests.US1_Registering…`, `US-1-AC1-register.png` |
| US-1 AC2 Told to confirm, can resend | Pass | `US-1-AC2-confirm-first.png` |
| US-1 AC3 Confirm and reach the dashboard | Pass | `US-1-AC3-confirm.png` |
| US-2 AC1 QR code, recovery codes, code at sign-in | Pass | `AuthTests.US2_Two_factor…`, `US-2-AC1-*.png` |
| US-2 AC2 Add a passkey and sign in with it | Pass | `u1-auth.spec.ts` with Chrome's virtual authenticator, `US-2-AC2-passkey-added.png` |
| US-2 AC3 Password needed again after 15 minutes | Pass | `AuthTests.US2_Sensitive_actions…` moves the clock; `US-2-AC3-confirm-password.png` |
| US-3 AC1 Reset a password | Pass | `AuthTests.US3…`, `US-3-AC1-new-password.png` |
| No account discovery | Pass | `AuthTests.Answers_do_not_reveal…` |
| Protected owner area | Pass | `AuthTests.Owner_endpoints_refuse_anonymous_people` |

## Review findings
| Finding | Outcome |
|---|---|
| **High:** someone could register another person's email with their own password and wait for the owner to confirm it | Fixed: confirming needs the password. Test: `US1_Nobody_can_prepare_an_account_for_someone_elses_email` |
| Response time could reveal an account | Fixed: a password is always hashed, and email is sent in the background |
| Emails with an apostrophe were refused | Fixed and tested |

## Gaps
- SMTP was never tried against a real mail server.
- Passkeys were tested with a virtual authenticator, not a physical device.
