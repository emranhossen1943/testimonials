# Tasks

## 1. Claude Code tooling

- [x] 1.1 Add a tool manifest pinning `dotnet-ef` 10.0.12; verify `dotnet tool restore` succeeds and `dotnet ef --version` prints 10.0.12 from the repo root
- [x] 1.2 Add `.claude/hooks/check-edit.mjs` and register it in `.claude/settings.json`, keeping the attribution settings; verify by piping sample hook input that a broken `.cs` file and a lint error each exit 2 with the error shown, and that a valid file and a `.md` file exit 0
- [x] 1.3 Verify the hook's build succeeds while the API is running
- [x] 1.4 Add `.mcp.json` with the Playwright MCP server; verify the configured command starts and that `claude mcp list` shows the server
- [ ] 1.5 Write `.claude/skills/verify-unit/SKILL.md` as described in design decision 10; verify each command in it runs as written
- [x] 1.6 Add `dotnet tool restore`, the hook, the skill and the MCP server to `CLAUDE.md`; verify the commands run as written

## 2. API tests and error handling

- [x] 2.1 Create `tests/Testimonials.Api.Tests`, add it to the solution; verify `dotnet build Testimonials.slnx` has no warnings
- [x] 2.2 Add the test factory with a disposable LocalDB database (create, migrate, drop, clean up old leftovers); verify a test sees the Identity tables, no `Testimonials_Test_*` database remains after the run, and the development database is untouched
- [x] 2.3 Add a health test for F-1; verify it passes
- [x] 2.4 Write failing tests for F-2 (unknown route) and F-3 (hidden failure details, using a test-only controller), then add problem details to `Program.cs`; verify both pass
- [x] 2.5 Apply the HTTPS redirect outside development only; verify `/api/health` over http gives 200 with no redirect or redirect warning in development

## 3. Client foundation

- [ ] 3.1 Install `react-router`, `@tanstack/react-query`, `tailwindcss` and `@tailwindcss/vite`, and set up the Tailwind plugin and theme tokens; verify `npm --prefix client run build` passes
- [ ] 3.2 Add `src/api/client.ts` and `src/api/health.ts` with no `any`; verify type checking and lint pass
- [ ] 3.3 Add the router, `AppLayout` and the Dashboard, Spaces, Billing and not-found pages, and remove the Vite starter files; verify F-4 to F-7 in the browser
- [ ] 3.4 Make the navigation work on small screens and by keyboard; verify F-8 at 375 px, and that the menu opens, closes and shows focus using only the keyboard
- [ ] 3.5 Add `ApiStatusNotice`; verify F-9 and F-10 by stopping and starting the API
- [ ] 3.6 Set the page title and favicon for the app; verify in the browser tab

## 4. Integration and verification

- [ ] 4.1 Update PRD §7.1 with the installed versions and statuses, including the repo-pinned `dotnet-ef`; verify they match the project files
- [ ] 4.2 Have an independent review subagent compare the diff with the spec; verify each finding is fixed or answered in `verification.md`
- [ ] 4.3 Run full builds, lint and `dotnet test`; verify there are no errors or warnings
- [ ] 4.4 Run `verify-unit` for `u0-foundation`; verify `verification.md` records pass or fail with evidence for each of F-1 to F-10, and all pass

## Workflow follow-up

- Open a pull request from `feature/u0-foundation` when asked.
- Archive the change once every criterion passes, then update `aidlc-docs/aidlc-state.md` and `aidlc-docs/audit.md`.
