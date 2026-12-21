---
name: verify-unit
description: Verify a finished unit of work against its OpenSpec change - build, lint, tests, then a browser check of every acceptance criterion - and write verification.md with evidence. Use when a unit's tasks are implemented and it needs checking before archive, or when the user says "verify u0" or "verify unit".
---

# Verify a unit

Input: an OpenSpec change name such as `u0-foundation`. If none is given and `openspec list` shows exactly one change, use
that one; otherwise ask.

This skill **checks and reports**. It doesn't fix code, and never marks a criterion as passed without checking it in this
run. Fixes happen afterwards, followed by a new run.

## 1. Collect the criteria

Read `openspec/changes/<change>/specs/**/spec.md`. Every scenario is one criterion. Where a scenario cites a user story
(for example US-4 AC2), read that criterion in `aidlc-docs/inception/user-stories.md` too, and check that no criterion of
the unit's stories is missing from the spec.

## 2. Automated checks

Run from the repo root. Stop any running API first, because it locks the build output.

```powershell
dotnet tool restore
dotnet build Testimonials.slnx --no-incremental
dotnet test Testimonials.slnx
npm --prefix client run lint
npm --prefix client run build
openspec validate <change> --strict
```

Any error **or warning** is a failed check. Record the number of tests that passed. Continue with the browser checks if the
app still builds, so that one run reports everything.

## 3. Start the app

```powershell
dotnet ef database update --project src/Testimonials.Api
```

Then start each of these as a background command:

```powershell
dotnet run --project src/Testimonials.Api --launch-profile http
```
```powershell
npm --prefix client run dev
```

Wait until `http://localhost:5004/api/health` and `http://localhost:5173` both respond.

## 4. Check each criterion

- Use the Playwright MCP tools (`mcp__playwright__*`). If they aren't available, use the built-in browser tools and say so
  in the report.
- Do what the scenario's WHEN says, then check its THEN and every AND. Check the result on the page, not in the code.
- Check criteria about API responses with an HTTP request or name the test that covers them.
- Check every new page at 375 px wide as well as on desktop, and look for browser console errors.
- Use made-up test data only.
- Add the checks to the browser tests in `e2e/tests/` where they can be repeated: `npm --prefix e2e test`.
- Save screenshots in `docs/evidence/<change>/`, named after the criterion, for example `F-8-mobile-menu.png`. The browser
  tests do this when the environment variable `EVIDENCE` is `1`.

## 5. Write the report

Write `openspec/changes/<change>/verification.md`:

```markdown
# Verification — <change>

**Date:** <date> · **Commit:** <short hash, plus "with uncommitted changes" if so> · **Browser:** <tool used>
**Result:** <n> of <total> criteria pass

## Automated checks
| Check | Result |
|---|---|

## Acceptance criteria
| Criterion | Result | Evidence |
|---|---|---|

## Review findings
| Finding | Outcome |
|---|---|

## Gaps
<failed or unchecked criteria and what is wrong, or "None">
```

Results are **Pass**, **Fail** or **Not checked** (with the reason). Evidence is what was observed, a test name or a
screenshot link.

## 6. Clean up

Stop the API and client you started. Tell the user the result, listing failures first.
