# Verification — u3-public-submission

**Date:** 2026-12-21 · **Commit:** `f0ac08d` · **Browser:** Chrome, driven by Playwright (`e2e/`)
**Result:** 7 of 7 criteria pass

## Automated checks
| Check | Result |
|---|---|
| `dotnet build Testimonials.slnx --no-incremental` | 0 errors, 0 warnings |
| `dotnet test Testimonials.slnx` | 98 of 98 pass |
| `npm --prefix client run lint` and `build` | Clean |
| `npm --prefix e2e test` | 30 of 30 pass |
| `openspec validate u3-public-submission --strict` | Valid |

## Acceptance criteria
Screenshots are in [`docs/evidence/u3-public-submission/`](../../../../docs/evidence/u3-public-submission/).

| Criterion | Result | Evidence |
|---|---|---|
| US-6 AC1 Page with texts and theme | Pass | `US-6-AC1-public-page.png` |
| US-6 AC2 Configured fields, required ones | Pass | `SubmissionTests.US6_Missing_and_invalid…`, `US-6-AC2-missing-field.png` |
| US-6 AC3 Stars only when collected | Pass | `US-6-AC3-no-rating-mobile.png` |
| US-6 AC4 Consent given or withheld | Pass | `SubmissionTests.US6_Anyone_can…` |
| US-6 AC5 Funny message and animation | Pass | `US-6-AC5-thank-you.png` |
| US-6 AC6 Full space | Pass | `SubmissionTests.US6_A_full_space…` with parallel submissions, `US-6-AC6-full.png` |
| Photo checks and rate limit | Pass | `SubmissionTests` |

## Review findings
| Finding | Outcome |
|---|---|
| Photos over 3 MB got an unhelpful error | Fixed: checked in the browser first; tested with 5 MB and 8 MB |
| Deleting a space could leave photos behind while one was being loaded | Fixed: deletes wait for submissions and work on open files; tested |

## Gaps
- Photos keep their metadata, such as location. Accepted in the data model (Q10).
