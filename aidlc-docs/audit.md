# AI-DLC Audit Log

Decisions, approvals and course corrections, newest last.

| Date | Phase | Entry |
|---|---|---|
| 2026-12-01 | Inception | Read product brief (`Breaf.md`). Gaps flagged: stack, billing interval, cancellation, limit behaviour, auth method, wall-of-love meaning. |
| 2026-12-01 | Inception | User chose stack: ASP.NET Core Web API (.NET 10) + React; database SQL Server. |
| 2026-12-01 | Inception | Workspace set up: solution, API with EF Core + Identity + Stripe.net, Vite React-TS client, `InitialIdentity` migration applied to LocalDB. Done before formal Inception — recorded here as workspace setup. |
| 2026-12-01 | Inception | Course correction: EF Core/Identity 11.0.0 target .NET 11 only → pinned to 10.0.12. Transitive `System.Security.Cryptography.Pkcs` (via SqlClient) flagged vulnerable at 9.0.11 and 10.0.12 → pinned to 10.0.15; build now warning-free. |
| 2026-12-01 | Inception | User chose auth features: registration, email verification, two-factor auth, passkeys, password confirmation. |
| 2026-12-01 | Inception | User chose a lightweight AI-DLC workflow (own rules in `CLAUDE.md` + `aidlc-docs/`), not the AWS rule set. |
| 2026-12-01 | Inception | Drafted requirements, user stories, data model, units of work. Assumptions A1–A5 proposed. **Awaiting approval.** |
| 2026-12-01 | Inception | Compared scope with testimonial.to (home, pricing, features, widgets pages). Proposed 5 optional additions; awaiting user choice. |
| 2026-12-01 | Inception | User confirmed Stripe as the payment provider (already planned: Checkout, webhooks, Customer Portal — FR-7, U7). |
| 2026-12-01 | Inception | Brief moved and renamed `Breaf.md` → `docs/PRD.md`; references updated. |
| 2026-12-01 | Inception | User asked for a properly structured PRD. Original brief preserved as `docs/brief.md`; `docs/PRD.md` rewritten (overview, goals, personas, journeys, prioritised requirements, pricing, NFRs, tech, release plan, risks, open questions Q1–Q7). |
| 2026-12-01 | Inception | Scaffold + Inception docs committed (`03edcab`, originally `7e3a625`) and pushed to GitHub. |
| 2026-12-01 | Inception | **User accepted all proposed answers Q1–Q7.** Q3: wall of love = embeds only. Q5: form stops at limit. Q6: Job title added as optional field (requirements, stories, data model, PRD updated). Inception **approved**. |
| 2026-12-01 | Inception | User chose **OpenSpec** for the project. Installed `@fission-ai/openspec` 2.2.0 globally; `openspec init --tools claude --scope project` added skills in `.claude/skills/` (+ `.agents/skills/`) and `openspec/`. Workflow: one OpenSpec change per unit; project rules in `openspec/config.yaml`; CLAUDE.md updated. |
| 2026-12-01 | Inception | Reviewed PRD against the project. Added PRD §7.1 Dependencies (installed vs. planned per unit, built-in features, tools). Gaps found, all owned by planned units: client libs + test project + Playwright MCP + dotnet-ef update (U0); email sender, confirmed-email, cookie-only auth, passkey schema (U1); Stripe keys/user-secrets and Stripe CLI (U7); embed frame headers (U5); README (M5). |
| 2026-12-01 | Inception | Data model designed through a 13-question interview using a sample world (Alice: Free, Bilal: Pro; 2 spaces each). User accepted every recommendation: Q1 plan from `Subscription` mirroring Stripe · Q2 customer details on each testimonial · Q3 Off/Optional/Required columns on `Space` (replaces `SpaceField`) · Q4 three independent curation flags, hidden wins · Q5 many `EmbedWidget`s per space, GUID ids · Q6 stable, owner-editable slug · Q7 hard delete, limits count stored rows · Q8 theme name column · Q9 keep ratings, toggle controls form only · Q10 photos on disk, `PhotoKey` · Q11 `StripeEvent` log + re-fetch from Stripe · Q12 UTC storage, chart grouped in browser time zone · Q13 column sizes and validation. |
| 2026-12-01 | Inception | **Data model approved**; written to `docs/data-model.md`. The Inception draft now points there; PRD, CLAUDE.md, openspec/config.yaml and state updated. |
| 2026-12-07 | Inception | User asked for the Claude GitHub Action on this repo only. Added `.github/workflows/claude.yml` (runs on `@claude` mentions) by manual setup, because `gh auth login` would grant access to all repos. App install and repo secret are done by the user on GitHub. |
| 2026-12-07 | Inception | User asked to remove Claude as a GitHub contributor. Approved rewriting history: Claude co-author lines removed from `main` and `chore/claude-github-action`, then force-pushed (all commit IDs changed, files identical). Attribution turned off in `.claude/settings.json`. |
| 2026-12-07 | Construction | U0 Foundation proposed as OpenSpec change `u0-foundation`. U0 has no user stories, so its scenarios trace to NFRs with ids F-1 to F-10. `dotnet-ef` to be pinned in the repo instead of updated globally. **Awaiting approval.** |
| 2026-12-07 | Construction | **User approved the U0 plan.** Implementation started. |
| 2026-12-07 | Construction | User asked to pause automatic PR reviews. Disabled the "Claude PR Review" workflow in GitHub Actions (file unchanged; re-enable it there). `@claude` mentions stay on. |
| 2026-12-21 | Construction | User asked to complete the whole assignment without further questions. **Per-unit approval stops are waived**; every unit still gets a written plan, tests and verification. Units are merged to `main` with merge commits. |
| 2026-12-07 | Inception | User expected Claude to review PRs automatically; `claude.yml` only answers `@claude` mentions. Added `.github/workflows/claude-review.yml` to review each non-draft PR when opened or updated. |
| 2026-12-21 | Construction | U0–U4 and U6 built one after another, U5 and U7 at the same time by two subagents in separate worktrees. Merging needed two small conflict fixes; the billing migration was regenerated on top of the embed one. |
| 2026-12-21 | Construction | Course correction: two merges to `main` were made while a test was failing, because the merge was chained after the test command. Both were fixed right away. Merges now only run after tests pass (rule in `CLAUDE.md`). |
| 2026-12-21 | Construction | Course correction: real SQL Server tests caught that EF's generated passkey migration couldn't alter primary key columns. Fixed by hand. |
| 2026-12-21 | Construction | Independent review by a subagent: 9 findings, all fixed. The serious one let someone prepare an account for another person's email address. Confirming an email now needs the password (US-1 AC3 reworded). |
| 2026-12-21 | Operations | 98 API tests and 30 browser tests pass. Not verified: real Stripe, a real mail server, physical passkey devices, browsers other than Chrome. README, demo recording and reflection draft added. |
