# Verification — u0-foundation

**Date:** 2026-12-21 · **Commit:** `f0ac08d` · **Browser:** Chrome, driven by Playwright (`e2e/`)
**Result:** 10 of 10 criteria pass

## Automated checks
| Check | Result |
|---|---|
| `dotnet build Testimonials.slnx --no-incremental` | 0 errors, 0 warnings |
| `dotnet test Testimonials.slnx` | 98 of 98 pass |
| `npm --prefix client run lint` and `build` | Clean |
| `npm --prefix e2e test` | 30 of 30 pass |
| `openspec validate u0-foundation --strict` | Valid |

## Acceptance criteria
Screenshots are in [`docs/evidence/u0-foundation/`](../../../../docs/evidence/u0-foundation/).

| Criterion | Result | Evidence |
|---|---|---|
| F-1 Health check | Pass | `HealthTests.F1` |
| F-2 Unknown API route | Pass | `ErrorFormatTests.F2` |
| F-3 Failure hides internals | Pass | `ErrorFormatTests.F3` |
| F-4 Opening the app | Pass | `u0-foundation.spec.ts`, `F-4-dashboard.png` |
| F-5 Moving between pages | Pass | `u0-foundation.spec.ts`; checks that the page isn't reloaded |
| F-6 Opening a page directly | Pass | `u0-foundation.spec.ts` |
| F-7 Unknown address | Pass | `F-7-not-found.png` |
| F-8 Phone, touch and keyboard | Pass | `F-8-mobile-menu.png`, no sideways scrolling at 375 px |
| F-9 API is down | Pass | `F-9-api-down.png` |
| F-10 API comes back | Pass | `u0-foundation.spec.ts` |

## Review findings
| Finding | Outcome |
|---|---|
| README was empty | Written in the Operations phase |

## Gaps
- The Playwright MCP server timed out at first, because `npx` downloaded it on every start. It is now a pinned dependency and starts in about a second. The repeatable checks run as a Playwright test suite; the MCP server was used to look around the running app.
