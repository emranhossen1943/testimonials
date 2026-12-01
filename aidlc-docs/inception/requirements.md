# Requirements — Testimonials (Inception)

Status: **Approved 2026-12-01**. Source: `docs/brief.md`; product-level summary in `docs/PRD.md` + decisions in `../audit.md`.

## 1. Goal
A minimal testimonial.to clone: collect testimonials through a shareable public page, manage them,
and display them on any website through an embed. Freemium with one paid plan.

## 2. Roles
| Role | Description |
|---|---|
| **User** (account owner) | Signs up, creates spaces, manages testimonials, embeds, pays. |
| **Customer** | Anonymous visitor who submits a testimonial via a public link. No account. |

## 3. Functional requirements

### FR-1 Authentication (ASP.NET Core Identity)
- FR-1.1 **Registration** with email + password; anyone can sign up.
- FR-1.2 **Email verification**: login is blocked until the email is confirmed; resend link available.
  Dev: emails are written to the API log (no SMTP needed). Prod: SMTP via config.
- FR-1.3 **Two-factor authentication** (authenticator app / TOTP): enable with QR code, recovery codes, disable.
- FR-1.4 **Passkeys** (WebAuthn): register a passkey from settings, sign in with a passkey, remove a passkey.
- FR-1.5 **Password confirmation**: sensitive actions (delete space, disable 2FA, add/remove passkey,
  change email/password) require re-entering the password; a confirmation is valid for 15 minutes.
- FR-1.6 Login, logout, forgot/reset password. Session = HTTP-only auth cookie (same origin via proxy).

### FR-2 Spaces
- FR-2.1 Create a space: **title**, **subtitle**, **ask** (question/prompt shown to customers).
- FR-2.2 Fields: **Name** and **Email** are always on and required (locked).
  Optional predefined fields — **Job title**, **Company name**, **Social link**, **Profile photo** — each can be turned on,
  and each turned-on field has a **required** toggle.
- FR-2.3 **Collect rating** toggle (1–5 stars).
- FR-2.4 **Theme**: pick one of 4 predefined themes (Light, Dark, Sunset, Ocean) for the public page.
- FR-2.5 On create: **success page** with the public link (`/s/{slug}`) and a copy button.
- FR-2.6 List, edit and delete own spaces (delete requires password confirmation, deletes its testimonials).
- FR-2.7 Slug is generated from the title, unique, URL-safe.

### FR-3 Public submission page (`/s/{slug}`, anonymous)
- FR-3.1 Shows space title, subtitle, ask, styled with the space theme.
- FR-3.2 Shows exactly the fields the space enables; required ones are validated client- and server-side.
- FR-3.3 Rating input shown only if the space collects ratings.
- FR-3.4 Profile photo upload: JPG/PNG/WebP, max 2 MB.
- FR-3.5 **Consent** checkbox: "You may share this testimonial on social media" (stored as yes/no, optional).
- FR-3.6 On submit: a **funny confirmation** — random message from a list + an animated GIF bundled with the app
  (no hotlinking third-party memes).
- FR-3.7 If the space has hit its plan's testimonial limit, the page says it isn't accepting testimonials right now.
- FR-3.8 Basic abuse protection: rate limit per IP on submit.

### FR-4 Inbox (per space)
- FR-4.1 List testimonials, newest first, **favorites pinned on top**. Each card: submitter (name, email,
  job title, company, social link, photo), text, rating, consent, date.
- FR-4.2 Actions per card: **Favorite** (star toggle), **Wall of love** (heart toggle), and a **⋯ menu**
  with **Edit**, **Hide from public / Unhide**, **Delete** (with confirm).
- FR-4.3 Filters: All / Favorites / Wall of love / Hidden.
- FR-4.4 Edit allows changing text, rating, name, job title, company, social link.

### FR-5 Embed builder (per space)
- FR-5.1 Options: layout **Masonry** or **Carousel**; **dark mode** on/off; **animation** (None, Fade, Slide);
  **background color**; show rating on/off.
- FR-5.2 **Live preview** updates as options change, using the space's real testimonials.
- FR-5.3 Embed shows testimonials marked **Wall of love** and **not hidden**; favorites first.
- FR-5.4 Generates an embed snippet: a `<script>` tag that injects an auto-resizing `<iframe>`
  pointing to `/embed/{widgetId}`. A plain `<iframe>` snippet is offered too.
- FR-5.5 Widget settings are saved server-side, so changing them updates every site without re-pasting code.
- FR-5.6 Embed works on any origin (iframe allowed from any site; no auth needed to view).

### FR-6 Dashboard
- FR-6.1 Counters: total testimonials, unique customers (distinct emails), average rating,
  wall-of-love count, number of spaces — across all spaces, with a space filter.
- FR-6.2 **Time chart** of testimonials collected, with **density** (Daily / Weekly / Monthly)
  and range (7 / 30 / 90 days / all time).
- FR-6.3 Plan usage: spaces used / limit, and per-space testimonials used / limit.
- FR-6.4 Free users see an **upgrade banner** linking to Billing.
- FR-6.5 Quick links to each space's inbox, embed builder and public page.

### FR-7 Plans & billing
| Plan | Price | Spaces | Testimonials per space |
|---|---|---|---|
| Free | $0 | 3 | 100 |
| Pro | $9.99 / month | 25 | 1,000 |

- FR-7.1 Billing page shows both plans, current plan, and an **Upgrade** button (free users).
- FR-7.2 Upgrade → **Stripe Checkout** (subscription mode) → back to `/billing/success` with a success message.
- FR-7.3 The upgrade is recorded **only from Stripe webhooks** (`checkout.session.completed`,
  `customer.subscription.updated`, `customer.subscription.deleted`), verified by signature, processed idempotently.
- FR-7.4 Subscribed users see "You're on Pro" with renewal date and a **Manage subscription** button
  (Stripe Customer Portal: cancel, update card).
- FR-7.5 After cancellation ends, the user is back on Free. Existing data is kept; new spaces/testimonials
  are blocked while over the Free limits.
- FR-7.6 Limits are enforced on the server: creating a 4th space on Free → error with upgrade prompt.

## 4. Non-functional requirements
- NFR-1 Security: ownership checks on every owner endpoint; antiforgery/same-site cookies; secrets in user-secrets;
  uploads validated by type and size; HTML in testimonials is escaped (no XSS in inbox or embed).
- NFR-2 Responsive UI (mobile → desktop) for every page, including the public form and embed.
- NFR-3 Performance: dashboard and inbox respond < 500 ms with 1,000 testimonials in a space.
- NFR-4 Tests: API integration tests per unit (xUnit + WebApplicationFactory); UI flow checked in a browser per unit.
- NFR-5 Runs locally with one command each for API and client; README documents setup incl. Stripe CLI for webhooks.

## 5. Out of scope (for now)
Video testimonials, importing from social networks, team members, custom domains, multiple paid plans,
annual billing, analytics beyond FR-6.

## 6. Decisions (confirmed by the user 2026-12-01; PRD §10 Q1–Q7)
- A1 "Missionary style" in the brief means **masonry** layout.
- A2 Pro is billed **monthly**.
- A3 "Wall of love" = the set of testimonials shown in embeds (no separate public wall page in v1).
- A4 "Social links" = one URL field (e.g. LinkedIn or X profile).
- A5 Front-end libraries: React Router, TanStack Query, Tailwind CSS, Recharts.
- A6 At the plan limit the public form **stops accepting** testimonials (FR-3.7).
- A7 **Job title** is an optional predefined field (FR-2.2).
- A8 Working product name: "Testimonials".
