# Testimonials — CLAUDE.md

A minimal testimonial.to-style SaaS: users create **spaces**, share a public link, collect testimonials,
manage them in an **inbox**, embed them on any website, and upgrade via **Stripe**.
Product requirements: `docs/PRD.md` (original brief: `docs/brief.md`). Detailed, approved specs live in
`aidlc-docs/inception/` — keep the PRD and those docs in sync; they win over the original brief.

## Stack
- **API:** ASP.NET Core Web API (.NET 10, controllers) — `src/Testimonials.Api`
- **DB:** SQL Server (LocalDB in dev) via EF Core 10; ASP.NET Core Identity for accounts
- **Client:** React 19 + TypeScript + Vite — `client/`; dev server proxies `/api` → `http://localhost:5004`
- **Payments:** Stripe Checkout + webhooks (`Stripe.net`)

## Commands (run from repo root)
```powershell
dotnet build Testimonials.slnx
dotnet run --project src/Testimonials.Api --launch-profile http   # API on :5004
dotnet test                                                        # once tests exist
dotnet ef migrations add <Name> --project src/Testimonials.Api -o Data/Migrations
dotnet ef database update --project src/Testimonials.Api
npm --prefix client run dev      # client on :5173
npm --prefix client run build
npm --prefix client run lint
```

## AI-DLC workflow (lightweight) — follow it on every task
Work moves through phases. **Never skip an approval gate.**

1. **Inception** (once, then on scope changes) — `aidlc-docs/inception/`
   requirements → user stories → data model → units of work. Stop and get user approval.
2. **Construction** (per unit of work) — `aidlc-docs/construction/<unit>/`
   1. **Plan:** write `plan.md` (endpoints, entities, screens, tests, files to touch). Stop for approval.
   2. **Implement:** only what the plan says. Note any deviation in the plan file.
   3. **Verify:** build, tests, then a UI check of the unit's flow in the browser. Write `verification.md`
      listing each acceptance criterion as pass/fail with evidence.
   4. Fix gaps, re-verify, then mark the unit done in `aidlc-state.md`.
3. **Operations** (end) — README, screenshots/recording, reflection.

Bookkeeping, every session:
- Read `aidlc-docs/aidlc-state.md` first to find the current phase/unit.
- Append decisions, user approvals and course corrections to `aidlc-docs/audit.md` (date + one line each).
- If a requirement is unclear, ask — don't invent. Record the answer in `audit.md` and the relevant doc.

## Conventions
- API routes under `/api/...`; public (anonymous) routes under `/api/public/...`. Return DTOs, never EF entities.
- Every owner-scoped query filters by the current user's id — no cross-account access.
- Plan limits (spaces per user, testimonials per space) are enforced **server-side** in one place (`PlanLimits` service).
- Secrets (Stripe keys, SMTP) go in `dotnet user-secrets`, never in `appsettings*.json` or git.
- Schema changes only through EF migrations; never edit an applied migration.
- Keep the client typed: API types in `client/src/api/`. No `any`.
- Small, focused commits per unit step; message says which unit (e.g. `U3: public submission form`).
