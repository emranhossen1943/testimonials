# Tasks

## 1. API
- [x] 1.1 Configure Identity (cookie, confirmed email, lockout, schema v3) and add migration `AddPasskeys`; verify it applies to a new and an existing database
- [x] 1.2 Add email senders and the development mailbox; verify a registration shows up in the mailbox and that the mailbox doesn't exist outside development
- [x] 1.3 Add register, confirm, resend, login, logout, me, forgot and reset; verify with API tests for US-1, US-3 and account discovery
- [x] 1.4 Add two-factor and password confirmation; verify with API tests for US-2 AC1 and AC3
- [x] 1.5 Add passkeys, change password and change email; verify access rules with API tests

## 2. Client
- [x] 2.1 Add shared form components and the session query; verify build and lint
- [x] 2.2 Add sign-in, registration, confirmation and reset pages and protect the app pages; verify US-1 and US-3 in the browser
- [x] 2.3 Add the account page with two-factor, passkeys, email and password; verify US-2 in the browser

## 3. Verification
- [x] 3.1 Full build, lint, API and browser tests; verify `verification.md` covers every criterion of US-1 to US-3
