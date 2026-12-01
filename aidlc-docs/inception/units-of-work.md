# Units of Work — Testimonials (Inception)

Status: **Approved 2026-12-01**. Each unit is one **OpenSpec change** (`openspec/changes/u<N>-<name>/`):
propose → approve → apply → verify → archive.

## Units
| Unit | Scope | Stories | Depends on |
|---|---|---|---|
| **U0 Foundation** | Scaffold (done), test project, client libs (Router, TanStack Query, Tailwind), app shell + layout, Claude Code hooks/skill setup | — | — |
| **U1 Auth** | Identity config, email sender, 2FA, passkeys, password confirmation; React auth + account-security pages | US-1, US-2, US-3 | U0 |
| **U2 Spaces** | Space CRUD, field config, themes, success page, `PlanLimits` service (space limit) | US-4, US-5 | U1 |
| **U3 Public submission** | `/s/{slug}` page, validation, photo upload, consent, funny confirmation, testimonial limit, rate limit | US-6 | U2 |
| **U4 Inbox** | List, filters, favorite, wall of love, edit, hide, delete | US-7, US-8 | U3 |
| **U5 Embed** | Widget builder + live preview, `/embed/{id}` page, `embed.js` loader with auto-resize | US-9 | U3 |
| **U6 Dashboard** | Counters, time chart with density/range, plan usage, upgrade banner | US-10 | U3 |
| **U7 Billing** | Stripe Checkout, webhooks (idempotent), Customer Portal, billing page, plan-aware limits | US-11, US-12 | U2 |

```mermaid
flowchart LR
    U0 --> U1 --> U2 --> U3
    U3 --> U4
    U3 --> U5
    U3 --> U6
    U2 --> U7
```

## Parallel work (assignment requirement)
After U3 is merged, **U5 Embed** and **U7 Billing** run in **parallel sessions on separate branches/worktrees**
(`feature/u5-embed`, `feature/u7-billing`). They touch different controllers, pages and tables; the only shared
files are `AppDbContext.cs`, the migrations folder and the client router — merge one first, then rebase the
other and regenerate its migration so the migration chain stays linear.
U4 and U6 run in the main session meanwhile.

## Agentic tooling plan (assignment needs at least two)
| Tool | Use | Set up in |
|---|---|---|
| **OpenSpec** | Spec-driven plan for every unit: proposal, spec deltas, design, tasks; archived into `openspec/specs/` when verified | installed (Inception) |
| **Subagents** | `Plan` agent drafts each unit's plan; an independent review subagent checks each unit's diff against its acceptance criteria before verification | every unit |
| **Hook** | `PostToolUse` on edits: run `dotnet build` for `.cs` changes and `oxlint` for client changes, so errors surface right away | U0 |
| **Skills** | OpenSpec skills (`openspec-propose`, `-apply-change`, `-archive-change`, …) drive each unit; plus a project skill `verify-unit`: runs build + tests, starts API and client, walks the unit's acceptance criteria in the browser, writes `verification.md` | Inception / U0 |
| **MCP (Playwright)** | Drives the UI checks in `verify-unit` and takes the screenshots needed for submission | U0 |

## Verification per unit
1. `dotnet build` and `npm --prefix client run build` pass with no warnings.
2. API integration tests for the unit pass (`dotnet test`).
3. Each acceptance criterion from `user-stories.md` is checked in the browser and recorded in
   `openspec/changes/<change>/verification.md` (pass/fail + evidence/screenshot).
4. Gaps are fixed and re-verified, then the change is archived and the unit marked done.
