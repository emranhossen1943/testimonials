# Proposal

**Unit:** U0 Foundation — [units-of-work.md](../../../../aidlc-docs/inception/units-of-work.md)

## Why

The repo builds, but it has no tests, the client is still the Vite starter page, and API errors have no
consistent format. U1–U7 all need these things, so building them once now stops each unit from inventing its own.

## What Changes

- **Tests:** a new API integration test project that runs against a real, disposable SQL Server database.
- **API errors:** unknown `/api` routes and unexpected failures return a standard JSON error without internal details.
- **HTTPS redirect:** applied outside development only, because the client's dev proxy talks to the API over http.
- **Client libraries:** routing, API data fetching and styling.
- **App shell:** navigation for Dashboard, Spaces and Billing (placeholder pages), a not-found page, a layout that
  works on phones, and a notice when the API can't be reached. The Vite starter page is removed.
- **Claude Code tooling:** a hook that builds or lints after each edit, a `verify-unit` skill, and the Playwright MCP server.
- **Pinned `dotnet-ef`:** version 10.0.12 in the repo, matching EF Core.

### Requirements covered

U0 has no FR or US ids: it delivers no user story. It covers these non-functional requirements from
[requirements.md](../../../../aidlc-docs/inception/requirements.md): **NFR-1** (no internal details leaked),
**NFR-2** (responsive UI), **NFR-4** (test setup) and **NFR-5** (runs locally with one command each).

The project rule says each scenario cites a user-story criterion. As U0 has none, its scenarios cite an NFR and carry
their own ids (**F-1 to F-10**), which `verification.md` checks.

### Out of scope

- Sign-in, sign-up, sign-out and protecting pages (U1). Until then the shell is visible without logging in.
- New database tables or migrations. The first ones come with U1 and U2.
- Real content on the Dashboard, Spaces and Billing pages (U6, U2, U7).
- The four public-page themes (U2, U3), and dark mode for the app itself.
- Automated client unit tests; NFR-4 asks for browser checks instead.
- A CI pipeline, and the full README (Operations phase).

## Capabilities

### New Capabilities
- `foundation`: behaviour shared by every product area — API health, API error format, app navigation, unknown
  pages, small-screen layout, and what users see when the API is unreachable.

### Modified Capabilities

None. `openspec/specs/` is empty.

## Impact

- **API:** `Program.cs` only. `GET /api/health` keeps its current response.
- **New:** `tests/Testimonials.Api.Tests`, `dotnet-tools.json`, `.mcp.json`, `.claude/hooks/`, `.claude/skills/verify-unit/`.
- **Client:** `App.tsx` and its styles and images are replaced; new `src/api`, `src/components`, `src/pages`.
- **Packages:** see [design.md](design.md). PRD §7.1 is updated with the installed versions.
- **For you:** Claude Code asks once to approve the Playwright MCP server, and it loads in a new session.
