# Design

## Context
`Program.cs` uses `AddIdentityApiEndpoints`. The passkey table is missing from `InitialIdentity`.

## Goals / Non-Goals
**Goals:** one cookie-based way in; no account discovery; every rule enforced by the API.
**Non-Goals:** a general identity server.

## Data, endpoints and access checks
- **Entities:** none of our own. Identity schema version 3 adds `AspNetUserPasskeys`. **Migration:** `AddPasskeys`.
- **Plan limits:** none. **Ownership:** every `/api/account` endpoint acts only on the signed-in user.

| Endpoint | Auth |
|---|---|
| `POST /api/auth/register`, `confirm-email`, `resend-confirmation`, `forgot-password`, `reset-password` | Anonymous |
| `POST /api/auth/login`, `login/2fa`, `login/passkey/options`, `login/passkey`; `GET /api/auth/me` | Anonymous |
| `POST /api/auth/logout`; `GET /api/account`; `POST /api/account/confirm-password`, `2fa/setup`, `2fa/enable` | Signed in |
| `POST /api/account/2fa/disable`, `2fa/recovery-codes`, `passkeys/options`, `passkeys`, `password`, `email`; `DELETE /api/account/passkeys/{id}` | Signed in + recent password |

## Decisions
1. **Own controllers instead of `MapIdentityApi`.** The generated endpoints always offer bearer tokens, link the
   confirmation email to the API and have no passkeys. Ours call the same `UserManager` and `SignInManager`.
2. **`SameSite=Strict` cookie as CSRF protection.** Other sites can't send it, and JSON bodies need a CORS preflight we
   never allow. Strict works because the pages are static and fetch their data after loading.
3. **Password confirmation is a claim in the auth cookie** holding the time, checked by `[RequireRecentPassword]`.
   Tamper-proof, no table. Signing in doesn't count as confirmation.
4. **Links use the configured `App:BaseUrl`**, never the request's Host header, which an attacker could set.
5. **Emails:** in development they go to the log and to `GET /api/dev/emails`, which exists only in development.
   Elsewhere they go through SMTP with MailKit.
6. **Endpoints that send email are rate limited** per IP address, and failed passwords lock the account for 5 minutes.
7. **All controllers require sign-in by default** (`MapControllers().RequireAuthorization()`); public ones opt out.
   Forgetting an attribute then fails safely.

8. **Confirming needs the password too.** Added after the independent review: without it, someone could register another
   person's address with a password of their own and wait for the owner to open the link. A reset link also proves the
   address, so it finishes a registration as well.
9. **Email goes out in the background outside development**, so neither delay nor a mail server error reveals an account.

## Risks / Trade-offs
- [Passkeys need a real browser] → Tested in Chrome with its virtual authenticator, not in the API tests.
- [SMTP isn't tried against a real mail server] → Listed as not verified.
