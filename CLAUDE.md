# Testimonials — CLAUDE.md

A minimal testimonial.to-style SaaS: users create **spaces**, share a public link, collect testimonials,
manage them in an **inbox**, embed them on any website, and upgrade via **Stripe**.
Product requirements: `docs/PRD.md` (original brief: `docs/brief.md`). Data model and its business rules:
`docs/data-model.md` — entities and migrations must match it. Detailed, approved specs live in
`aidlc-docs/inception/` — keep the PRD and those docs in sync; they win over the original brief.

## Stack
- **API:** ASP.NET Core Web API (.NET 10, controllers) — `src/Testimonials.Api`
- **DB:** SQL Server (LocalDB in dev) via EF Core 10; ASP.NET Core Identity for accounts
- **Client:** React 19 + TypeScript + Vite — `client/`; dev server proxies `/api` → `http://localhost:5004`
- **Payments:** Stripe Checkout + webhooks (`Stripe.net`)

## Commands (run from repo root)
```powershell
dotnet tool restore               # once per clone: installs the pinned dotnet-ef
npm --prefix client install       # once per clone
dotnet build Testimonials.slnx
dotnet run --project src/Testimonials.Api --launch-profile http   # API on :5004
dotnet test Testimonials.slnx                                      # needs LocalDB; uses its own temporary database
dotnet ef migrations add <Name> --project src/Testimonials.Api -o Data/Migrations
dotnet ef database update --project src/Testimonials.Api
npm --prefix client run dev      # client on :5173
npm --prefix client run build
npm --prefix client run lint
npm --prefix e2e test            # browser tests: own ports, database and fake Stripe; needs `npm --prefix e2e install` once
openspec list                    # active changes (add --specs for specs)
openspec validate <change>       # check a change's artifacts
openspec show <change>           # view a change
```

## AI-DLC workflow (lightweight) — follow it on every task
Work moves through phases. **Never skip an approval gate.**

1. **Inception** (once, then on scope changes) — `aidlc-docs/inception/`
   requirements → user stories → data model → units of work. Stop and get user approval.
2. **Construction** (per unit of work) — **one OpenSpec change per unit**, on its own branch
   (`feature/u<N>-<name>`). OpenSpec CLI + skills are installed (`openspec/`, `.claude/skills/openspec-*`).
   1. **Plan = `openspec-propose`:** creates `openspec/changes/u<N>-<name>/` with `proposal.md`, spec deltas,
      `design.md`, `tasks.md`. Run `openspec validate <change>`. **Stop for approval.**
   2. **Implement = `openspec-apply-change`:** work through `tasks.md`, ticking tasks off. Deviations go into
      `design.md` (use `openspec-update-change` for plan changes).
   3. **Verify = `verify-unit`:** build, tests, then a UI check of the unit's flow in the browser. Write
      `openspec/changes/<change>/verification.md` listing each acceptance criterion as pass/fail with evidence.
   4. Fix gaps, re-verify, then **`openspec-archive-change`** — this merges the spec deltas into
      `openspec/specs/` (the living spec of how the system behaves). Mark the unit done in `aidlc-state.md`.
   Project rules for OpenSpec artifacts live in `openspec/config.yaml`.
3. **Operations** (end) — README, screenshots/recording, reflection.

Bookkeeping, every session:
- Read `aidlc-docs/aidlc-state.md` first to find the current phase/unit.
- Append decisions, user approvals and course corrections to `aidlc-docs/audit.md` (date + one line each).
- If a requirement is unclear, ask — don't invent. Record the answer in `audit.md` and the relevant doc.

## Claude Code tooling
- **Hook** (`.claude/hooks/check-edit.mjs`): after each `Edit`/`Write`, builds the solution for C# files or lints client
  `.ts`/`.tsx` files, and reports errors. Edits made through shell commands skip it, so build or lint those yourself.
- **Skill** `verify-unit`: checks a finished unit and writes its `verification.md`.
- **MCP** `playwright` (`.mcp.json`): browser checks and screenshots. Needs a one-time approval and a new session to load.

## Conventions
- API routes under `/api/...`; public (anonymous) routes under `/api/public/...`. Return DTOs, never EF entities.
- Every owner-scoped query filters by the current user's id — no cross-account access.
- Plan limits (spaces per user, testimonials per space) are enforced **server-side** in one place (`PlanLimits` service).
- Secrets (Stripe keys, SMTP) go in `dotnet user-secrets`, never in `appsettings*.json` or git.
- Schema changes only through EF migrations; never edit an applied migration.
- Keep the client typed: API types in `client/src/api/`. No `any`.
- Limits are checked under `AppDbContext.LockAsync`, inside a transaction, so parallel requests can't pass them.
- API errors the client reacts to carry a `code` (`this.Fail(...)`); field errors use `this.Invalid(...)`.
- Merge a unit only after its API and browser tests pass; don't chain the merge after a test command that may fail.
- Small, focused commits per unit step; message says which unit (e.g. `U3: public submission form`).
