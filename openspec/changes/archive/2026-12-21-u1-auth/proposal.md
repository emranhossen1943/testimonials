# Proposal

**Unit:** U1 Auth — [units-of-work.md](../../../../aidlc-docs/inception/units-of-work.md) ·
**Covers:** FR-1.1 to FR-1.6, US-1, US-2, US-3 ([requirements](../../../../aidlc-docs/inception/requirements.md),
[stories](../../../../aidlc-docs/inception/user-stories.md))

## Why

Every other owner feature needs to know who is signed in. The scaffold exposes Identity's default endpoints, which also
hand out bearer tokens, don't verify emails and have no passkeys or password confirmation.

## What Changes

- **BREAKING:** Identity's generated `/api/auth` endpoints are replaced by our own, which only use an HTTP-only cookie.
- Registration, email verification, resend, sign in and out, forgotten password.
- Two-factor sign-in with an authenticator app and recovery codes.
- Passkeys: add, sign in with, remove.
- Password confirmation, valid for 15 minutes, before sensitive actions.
- Change password and change email.
- Client pages for all of this. The app pages now require signing in.

### Out of scope
- Account deletion, social sign-in, SMS codes, roles and teams.

## Capabilities

### New Capabilities
- `auth`: accounts, sign-in methods, recovery and protection of sensitive actions.

### Modified Capabilities

None. `foundation` isn't archived yet and its behaviour stays the same; its pages now sit behind sign-in.

## Impact

- **API:** `Program.cs`, new `Auth/` and `Email/` folders, migration `AddPasskeys`. New package: MailKit.
- **Client:** sign-in pages, account page, shared UI components. New package: `qrcode.react`.
