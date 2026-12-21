# AI-DLC State

**Current phase:** Operations — all units are built, verified and archived
**Next step:** the user submits on the LMS. Optional: try payments with a Stripe test account (`docs/stripe-setup.md`).

## Inception — approved 2026-12-01
- [x] Workspace setup (solution, API, React client, LocalDB, Identity migration)
- [x] Requirements — `inception/requirements.md`
- [x] User stories — `inception/user-stories.md`
- [x] Data model — `../docs/data-model.md` (v1.0, designed by interview, approved 2026-12-01)
- [x] Units of work — `inception/units-of-work.md`
- [x] PRD — `../docs/PRD.md`
- [x] OpenSpec installed and configured — `../openspec/config.yaml`
- [x] User approval of Inception

## Construction
One OpenSpec change per unit: propose → approve → apply → verify → archive.

| Unit | Change | Proposed | Approved | Applied | Verified | Archived |
|---|---|---|---|---|---|---|
| U0 Foundation | `u0-foundation` | 2026-12-07 | 2026-12-07 | 2026-12-21 | 2026-12-21 | 2026-12-21 |
| U1 Auth | `u1-auth` | 2026-12-21 | waived | 2026-12-21 | 2026-12-21 | 2026-12-21 |
| U2 Spaces | `u2-spaces` | 2026-12-21 | waived | 2026-12-21 | 2026-12-21 | 2026-12-21 |
| U3 Public submission | `u3-public-submission` | 2026-12-21 | waived | 2026-12-21 | 2026-12-21 | 2026-12-21 |
| U4 Inbox | `u4-inbox` | 2026-12-21 | waived | 2026-12-21 | 2026-12-21 | 2026-12-21 |
| U5 Embed (parallel) | `u5-embed` | 2026-12-21 | waived | 2026-12-21 | 2026-12-21 | 2026-12-21 |
| U6 Dashboard | `u6-dashboard` | 2026-12-21 | waived | 2026-12-21 | 2026-12-21 | 2026-12-21 |
| U7 Billing (parallel) | `u7-billing` | 2026-12-21 | waived | 2026-12-21 | 2026-12-21 | 2026-12-21 |

The user waived the approval stops from U1 on (see `audit.md`).

## Operations
- [x] README (run steps, done/not-done features, agentic tools used and where)
- [x] Screenshots (`docs/evidence/`) and recording (`docs/submission/demo.webm`)
- [x] Reflection draft (`docs/submission/reflection.docx`)
- [x] Public GitHub repo — github.com/emranhossen1943/testimonials
