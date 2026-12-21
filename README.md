# Testimonials

Collect customer testimonials with one link, pick the best ones, and show them on any website.
A small clone of the idea behind [testimonial.to](https://testimonial.to/), with its own name, texts and design.

**Stack:** ASP.NET Core Web API (.NET 10) · EF Core + SQL Server · React 19 + TypeScript + Vite · Stripe

**[Watch the demo (2 minutes)](docs/submission/demo.webm)** · [Screenshots](docs/evidence) · [Requirements](docs/PRD.md) · [Data model](docs/data-model.md)

![Dashboard](docs/submission/dashboard.png)

## Run it

You need the [.NET 10 SDK](https://dotnet.microsoft.com/download) or newer, [Node.js 22.20+](https://nodejs.org) and SQL Server LocalDB, which comes
with Visual Studio or [SQL Server Express](https://learn.microsoft.com/sql/database-engine/configure-windows/sql-server-express-localdb). Commands are PowerShell, run from the repo root.

```powershell
npm --prefix client install
dotnet run --project src/Testimonials.Api --launch-profile http
```

In a second terminal:

```powershell
npm --prefix client run dev
```

Open <http://localhost:5173>. The database is created on the first start.

**Sample accounts.** Stop the API, run this once, and start it again:

```powershell
dotnet run --project src/Testimonials.Api --launch-profile http -- seed-demo
```

| Account | Plan | Password |
|---|---|---|
| `alice@sweetcrumbs.example` | Free | `demo-password-1` |
| `bilal@pixelforge.example` | Pro | `demo-password-1` |

They exist only in your local database. The command does nothing outside development.

**Your own account.** No email leaves your computer in development. Find the confirmation link in the API's log or at
<http://localhost:5004/api/dev/emails>.

**Payments** need a Stripe test account: follow [docs/stripe-setup.md](docs/stripe-setup.md). Everything else works without one.

**Without LocalDB** (macOS or Linux), point the app at any SQL Server with the environment variable `ConnectionStrings__Default`.
The tests always use LocalDB.

## Tests

```powershell
dotnet test Testimonials.slnx      # 98 API tests against a real, temporary SQL Server database
npm --prefix e2e install           # once
npm --prefix e2e test              # 30 browser tests in Chrome, with their own database and a fake Stripe server
```

## What's done

| Feature | Status |
|---|---|
| Sign up, email verification, password reset | ✅ |
| Two-factor sign-in, passkeys, password confirmation | ✅ |
| Spaces: fields, rating, 4 themes, live preview, public link | ✅ |
| Public page without an account: photo, rating, consent, funny thank-you GIF | ✅ |
| Inbox: favorite, wall of love, edit, hide, delete, filters | ✅ |
| Embed: masonry and carousel, dark mode, animation, background, live preview, script and iframe | ✅ |
| Dashboard: counters, chart by day, week or month, plan usage, upgrade banner | ✅ |
| Free and Pro limits, enforced on the server | ✅ |
| Stripe Checkout, webhooks, customer portal | ⚠️ Built, but only tested against a fake Stripe server |

**Not done or not checked**
- Paying with a real Stripe test card. It needs a Stripe account.
- Sending email through a real mail server, passkeys on a physical device, and browsers other than Chrome.
- Left out on purpose ([PRD §1.4](docs/PRD.md)): video, AI features, imports, teams, custom domains, yearly billing.

Every acceptance criterion, with its evidence, is in the `verification.md` of each unit under
[`openspec/changes/archive/`](openspec/changes/archive).

## How it was built with Claude Code

The project follows a light version of AI-DLC: agree on what to build, split it into units, then plan → build → verify each one.
[audit.md](aidlc-docs/audit.md) logs the decisions along the way.

| Tool | Where | What it did |
|---|---|---|
| **OpenSpec** | [`openspec/`](openspec) | One change per unit (U0–U7): proposal, spec, design and tasks before code. Finished specs are merged into `openspec/specs/` |
| **Subagents in parallel** | branches `feature/u5-embed`, `feature/u7-billing` | Built Embed and Billing at the same time in separate git worktrees. Merging needed two small conflict fixes and one regenerated migration |
| **Review subagent** | branch `fix/review-findings` | Read the whole app without knowing how it was made, and found 9 problems, one of them serious. All are fixed |
| **Hook** | [`.claude/hooks/check-edit.mjs`](.claude/hooks/check-edit.mjs) | Builds or lints after each file edit |
| **Skills** | [`.claude/skills/`](.claude/skills) | The OpenSpec skills, and our own `verify-unit` checklist |
| **MCP server** | [`.mcp.json`](.mcp.json) | Playwright, to look around the running app in a browser |
| **CLAUDE.md** | [`CLAUDE.md`](CLAUDE.md) | Commands, workflow and coding rules for every session |

## Project layout

```
src/Testimonials.Api/          API, one folder per feature
client/                        React app, and embed.js for other websites
tests/Testimonials.Api.Tests/  API tests
e2e/                           Browser tests and the script that records the demo
docs/                          PRD, data model, Stripe setup, screenshots
openspec/, aidlc-docs/         Specs, plans, verification and decisions
```
