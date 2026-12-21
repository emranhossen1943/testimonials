# Verification — u5-embed

**Date:** 2026-12-21 · **Commit:** `f0ac08d` · **Browser:** Chrome, driven by Playwright (`e2e/`)
**Result:** 5 of 5 criteria pass

## Automated checks
| Check | Result |
|---|---|
| `dotnet build Testimonials.slnx --no-incremental` | 0 errors, 0 warnings |
| `dotnet test Testimonials.slnx` | 98 of 98 pass |
| `npm --prefix client run lint` and `build` | Clean |
| `npm --prefix e2e test` | 30 of 30 pass |
| `openspec validate u5-embed --strict` | Valid |

## Acceptance criteria
Screenshots are in [`docs/evidence/u5-embed/`](../../../../docs/evidence/u5-embed/).

| Criterion | Result | Evidence |
|---|---|---|
| US-9 AC1 Live preview | Pass | `US-9-AC1-builder-masonry.png`, `US-9-AC1-AC2-builder-carousel-dark.png` |
| US-9 AC2 Copy both snippets | Pass | `u5-embed.spec.ts` reads the clipboard |
| US-9 AC3 Works on another website | Pass | Real second origin with two widgets, `US-9-AC3-other-website.png` and `-mobile.png` |
| US-9 AC4 Later changes show up | Pass | `US-9-AC4-after-change.png` |
| US-8 AC3 Hidden never in embeds | Pass | `EmbedTests` |

## Review findings
None for this unit.

## Gaps
- Only Chrome was tested.
- Swiping the carousel by touch wasn't tested; its buttons and arrow keys were.
