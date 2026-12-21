# Tasks

## 1. API
- [x] 1.1 Add `EmbedWidget` with migration `AddEmbedWidgets`; verify random ids and the cascade with a test
- [x] 1.2 Add the owner endpoints; verify ownership and validation with tests
- [x] 1.3 Add the public endpoint; verify content, order, hidden testimonials, ratings and that no email is returned
- [x] 1.4 Serve the built client outside development; verify the frame header, the fallback and API 404s with tests

## 2. Client
- [x] 2.1 Add `EmbedView` and the public embed page as a separate bundle; verify both layouts at 375 px and desktop
- [x] 2.2 Add `embed.js`; verify on a page of another origin with two widgets and a deleted one
- [x] 2.3 Add the builder with preview and snippets; verify US-9 AC1, AC2 and AC4 in the browser

## 3. Verification
- [ ] 3.1 Full build, lint, API and browser tests; verify `verification.md` covers US-9 and US-8 AC3
