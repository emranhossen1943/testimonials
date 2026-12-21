# Design

## Context

See [proposal.md](proposal.md) for motivation. Facts that shape the approach:

- `Program.cs` wires EF Core, Identity endpoints under `/api/auth`, controllers and OpenAPI. It has no error handling,
  and it redirects to HTTPS in every environment.
- The only controller is `HealthController`. The only migration is `InitialIdentity`.
- The client has React and Vite only. Its dev server forwards `/api` to `http://localhost:5004`.
- Development is on Windows. A running API locks its own DLLs, so a second build into the same folder fails.
- `jq` is not installed, so hooks can't rely on it. Node is always present.

## Goals / Non-Goals

**Goals:**
- One obvious place for each later unit to add tests, pages and API calls.
- Tests that catch real SQL Server behaviour: unique indexes, check constraints, cascades.
- Edit feedback that works while the app is running.

**Non-Goals:**
- A component library. Shared components are extracted when a second unit needs them.
- Any abstraction over EF Core, such as repositories.

## Data, endpoints and access checks

| Item | U0 |
|---|---|
| EF entities and migration | None |
| `GET /api/health` | Existing; anonymous; returns `{ status: string }` |
| Other endpoints | None added. Identity's `/api/auth/*` endpoints stay as they are until U1 |
| Plan limits | None apply |
| Ownership checks | None apply: no owner data exists yet |

## Decisions

### 1. Tests run against LocalDB, not an in-memory database
Each test run creates a database named `Testimonials_Test_<guid>`, applies the real migrations and drops it at the end.
Test classes share it through one xUnit collection.
- **Why:** the data model relies on unique and filtered indexes, check constraints and cascades. This also tests the migrations.
- **Alternatives:** EF's in-memory provider ignores those rules. SQLite behaves differently from SQL Server. A SQL Server
  container would need Docker running.
- The connection string is overridden in the test factory, so tests can never touch the development database.

### 2. xUnit v3 on the 3.x line
`xunit.v3` 3.2.2, `xunit.runner.visualstudio` 3.1.5, a compatible `Microsoft.NET.Test.Sdk`, and
`Microsoft.AspNetCore.Mvc.Testing` 10.0.12, which matches the API's packages.
- **Why:** v2 (2.9.3) is no longer where new work happens, and 4.x is a new major version with nothing we need.
- **Fallback:** if v3 doesn't run cleanly under plain `dotnet test`, use 2.9.3 and record it here.

### 3. Built-in problem details for errors
`AddProblemDetails`, `UseExceptionHandler` (outside development) and `UseStatusCodePages`. Validation errors from
controllers already use the same format, so the client handles one shape.
- The failure test (F-3) uses a controller that throws and exists only in the test project.
- **Alternative:** a custom error envelope, which would be more code and differ from ASP.NET Core's own validation errors.

### 4. Client structure
```
client/src/
  api/         client.ts (typed fetch wrapper, ApiError), health.ts
  components/  AppLayout.tsx, ApiStatusNotice.tsx
  pages/       DashboardPage, SpacesPage, BillingPage, NotFoundPage
  router.tsx   all routes in one file
  main.tsx     providers only
```
- **`api/client.ts`** sends cookies on same-origin requests, asks for JSON, and turns a problem response into an
  `ApiError` with `status`, `title` and field errors. U1 adds antiforgery handling here if it needs it.
- **Queries** don't retry on 4xx responses, as repeating those can't help.
- **Routes:** app pages sit under `AppLayout`; the not-found page doesn't. Later public, auth and embed pages also sit
  outside it, so they don't inherit the app navigation.

### 5. Libraries
| Package | Current version | Use |
|---|---|---|
| `react-router` | 8.5.3 | Routing, used as a library (not its framework mode) |
| `@tanstack/react-query` | 5.x | Fetching and caching |
| `tailwindcss`, `@tailwindcss/vite` | 4.3.5 | Styling |

Install the newest release in each line that is at least a week old, to avoid brand-new releases. Today that matters
for `@tanstack/react-query`, whose latest release is one day old. The lock file pins the exact versions.

### 6. Visual style
A light, neutral app look with one accent colour, defined as Tailwind theme tokens in `index.css`, so later units reuse
names instead of raw colours. It is our own design, not a copy of testimonial.to. No icon package: U0 needs only a menu icon.

### 7. API status notice
`AppLayout` checks `/api/health` when the app opens. A failed request or any non-success response shows the notice;
Retry runs the check again. There is no background polling.
- When the API is down, the Vite proxy answers with a 5xx instead of a network error, so both must count as unreachable.

### 8. Edit hook in Node, building to a separate folder
`.claude/hooks/check-edit.mjs` runs after `Edit` and `Write`, as configured in `.claude/settings.json`:
- `.cs` and `.csproj` files: `dotnet build Testimonials.slnx --artifacts-path artifacts/hook`.
- `.ts` and `.tsx` files under `client/`: `oxlint` on that file.
- Anything else: exits at once.

On failure it exits with code 2 and prints the errors, which Claude then sees. The separate folder (already ignored by
git) avoids the DLL lock while the API runs.
- **Alternative:** one check when Claude stops. That is less noisy, but errors surface late. The approved plan asks for per-edit checks.

### 9. Playwright MCP at project level
`.mcp.json` runs `@playwright/mcp` 0.0.86 through `cmd /c npx`, which Windows needs, using the installed Chrome with an
isolated profile, so it never touches your own browser profile.
- A new MCP server loads only in a new session and after you approve it. If it isn't available, `verify-unit` uses the
  built-in browser and says so in `verification.md`.

### 10. `verify-unit` skill
`.claude/skills/verify-unit/SKILL.md` takes a change name and: builds both projects, runs the tests, starts the API and
client, checks every acceptance criterion in the browser, saves screenshots to the change's `evidence/` folder, writes
`verification.md`, and stops the servers. It reports failures and never fixes code or ticks a criterion it didn't check.

### 11. `dotnet-ef` pinned in the repo
A tool manifest pins 10.0.12. Checked: it takes priority over the older global 10.0.8, so `dotnet ef` commands stay the
same after one `dotnet tool restore`. Anyone who clones the repo gets the same version.
- **Alternative:** updating the global tool, as PRD §7.1 first suggested. That changes your machine and doesn't help reviewers.

### 12. Changes made while building
- **Browser checks are a Playwright test suite** in `e2e/`, not only one-off checks, so every unit can repeat them. It runs
  against the built client on its own ports and database. Screenshots go to `docs/evidence/`.
- **The MCP server runs from `e2e/node_modules`** instead of `npx`, which was too slow to start and only worked on Windows.
- **The database is created on start in development**, so one command runs the API (NFR-5).
- **The independent review covered all units together** at the end, instead of one review per unit.

## Risks / Trade-offs

- [The hook reports errors in the middle of a multi-file change] → Expected. The message lists compiler errors only, and
  the next edit checks again.
- [The hook slows down edits to C# files] → Builds are incremental after the first one. If it regularly takes more than
  about 15 seconds, switch to one check when Claude stops.
- [Edits made through shell commands skip the hook] → `verify-unit` always does a full build and lint.
- [A crashed test run leaves a test database behind] → The name prefix makes leftovers easy to find, and the test setup
  drops any older than a day.
- [The app is visible without signing in until U1] → There is no data to expose yet, and nothing is deployed.
