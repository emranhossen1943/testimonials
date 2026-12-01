# Product Requirements Document — Testimonials

| | |
|---|---|
| **Product** | Testimonials (working name) — a minimal testimonial-collection SaaS |
| **Reference product** | [testimonial.to](https://testimonial.to/) — features and flows only; own name, copy and visual design |
| **Status** | Approved v1.0 (2026-12-01) |
| **Last updated** | 2026-12-01 |
| **Source** | Original brief: [`brief.md`](brief.md) |
| **Detailed specs** | [`aidlc-docs/inception/`](../aidlc-docs/inception/) — requirements, user stories, data model, units of work |

---

## 1. Overview

### 1.1 Problem
Small businesses, freelancers and indie makers know social proof sells, but collecting testimonials is
awkward: they chase customers over email, copy quotes by hand, and paste screenshots into their site.

### 1.2 Solution
A web app where a user creates a **space**, shares one **public link**, and customers submit a testimonial
in under a minute without an account. The user curates submissions in an **inbox** and shows the best ones
on any website with a copy-paste **embed**. A **freemium** model with one paid plan (via Stripe) monetises it.

### 1.3 Goals
| # | Goal | Measured by |
|---|---|---|
| G1 | A new user can go from sign-up to a shareable collection link in under 3 minutes | Manual timed walkthrough |
| G2 | A customer can submit a testimonial in under 1 minute, without an account | Manual timed walkthrough |
| G3 | A user can embed testimonials on an external website with one snippet | Snippet works on a plain HTML page on another origin |
| G4 | Free users can upgrade to Pro end-to-end through Stripe | Stripe test-mode checkout → plan is Pro |

### 1.4 Non-goals (v1)
Video testimonials · AI features (spam filter, sentiment, reply drafts) · imports from social/review sites ·
integrations, REST API, webhooks for customers · team members · custom domains · multiple paid plans ·
annual billing · NPS surveys.

---

## 2. Users

| Persona | Who | Needs |
|---|---|---|
| **Owner** (account user) | Founder, freelancer, small-business marketer | Collect testimonials quickly, curate them, show them on their site, stay within budget |
| **Customer** (submitter) | The owner's client or user | Leave feedback fast, on any device, with no sign-up, and control consent |
| **Site visitor** | Visitor to the owner's website | See credible, good-looking testimonials that load fast |

---

## 3. User journeys

1. **Onboard** — Sign up → verify email → land on dashboard → create first space → success page with public link.
2. **Collect** — Owner shares link → customer opens `/s/{slug}` → fills in fields, rating, consent → submits →
   sees a funny thank-you.
3. **Curate** — Owner opens the space inbox → favorites the best → hearts some for the wall of love →
   edits a typo / hides one / deletes spam.
4. **Display** — Owner opens the embed builder → picks layout and style with live preview → copies the snippet →
   pastes it into their website.
5. **Monitor** — Owner checks dashboard counters and the collection chart, switching density and range.
6. **Upgrade** — Free owner sees the upgrade banner or hits a limit → Billing → Stripe Checkout → success →
   plan is Pro → later manages or cancels from Billing.

---

## 4. Features and requirements
Priority: **P0** = must have for v1 · **P1** = should have · **P2** = nice to have.
IDs match [`requirements.md`](../aidlc-docs/inception/requirements.md), which holds the full detail.

### 4.1 Accounts and security (FR-1)
| ID | Requirement | Priority |
|---|---|---|
| FR-1.1 | Anyone can register with email and password | P0 |
| FR-1.2 | Email verification before first login; resend link | P0 |
| FR-1.6 | Login, logout, forgot / reset password | P0 |
| FR-1.3 | Two-factor authentication (authenticator app) with recovery codes | P1 |
| FR-1.4 | Passkeys: register, sign in, remove | P1 |
| FR-1.5 | Password confirmation (valid 15 min) before sensitive actions | P1 |

### 4.2 Spaces (FR-2)
| ID | Requirement | Priority |
|---|---|---|
| FR-2.1 | Create a space with **title**, **subtitle** and **ask** (the question customers answer) | P0 |
| FR-2.2 | Fields: **Name** and **Email** always on and required; optional **Job title**, **Company**, **Social link**, **Profile photo**, each with a required toggle | P0 |
| FR-2.3 | Toggle star rating (1–5) collection | P0 |
| FR-2.4 | Choose one of 4 predefined themes for the public page | P0 |
| FR-2.5 | Success page with the public link and a copy button | P0 |
| FR-2.6 | List, edit and delete spaces | P0 |

### 4.3 Public submission page (FR-3)
| ID | Requirement | Priority |
|---|---|---|
| FR-3.1 | Shows the space's title, subtitle, ask and theme; no login | P0 |
| FR-3.2 | Shows exactly the configured fields; validates required ones | P0 |
| FR-3.3 | Star rating shown only if enabled for the space | P0 |
| FR-3.5 | Social-sharing **consent** checkbox, stored with the testimonial | P0 |
| FR-3.6 | Funny confirmation message with a bundled animated GIF | P0 |
| FR-3.4 | Profile photo upload (JPG/PNG/WebP, ≤ 2 MB) | P1 |
| FR-3.7 | Friendly message when the space is at its plan limit | P0 |
| FR-3.8 | Rate limiting on submissions | P1 |

### 4.4 Inbox (FR-4)
| ID | Requirement | Priority |
|---|---|---|
| FR-4.1 | List testimonials with submitter, text, rating, consent, date; favorites pinned on top | P0 |
| FR-4.2 | Per card: ★ **Favorite**, ♥ **Wall of love**, ⋯ menu with **Edit**, **Hide / Unhide**, **Delete** | P0 |
| FR-4.3 | Filters: All / Favorites / Wall of love / Hidden | P1 |

### 4.5 Embed builder (FR-5)
| ID | Requirement | Priority |
|---|---|---|
| FR-5.1 | Options: layout **Masonry** or **Carousel**, dark mode, animation, background color, show rating | P0 |
| FR-5.2 | Live preview that updates as options change | P0 |
| FR-5.3 | Embed shows wall-of-love testimonials that aren't hidden; favorites first | P0 |
| FR-5.4 | Copy-paste snippet: `<script>` loader that injects an auto-resizing `<iframe>`; plain iframe option | P0 |
| FR-5.5 | Settings are saved server-side, so the embed updates without re-pasting | P1 |

### 4.6 Dashboard (FR-6)
| ID | Requirement | Priority |
|---|---|---|
| FR-6.1 | Counters: total testimonials, unique customers, average rating, wall-of-love count, spaces | P0 |
| FR-6.2 | Time chart of testimonials collected; density Daily / Weekly / Monthly; range 7 / 30 / 90 days / all | P0 |
| FR-6.4 | Upgrade banner for free users | P0 |
| FR-6.3 | Plan usage against limits | P1 |
| FR-6.5 | Quick links per space: inbox, embed, public page | P1 |

### 4.7 Plans and billing (FR-7) — Stripe
| ID | Requirement | Priority |
|---|---|---|
| FR-7.1 | Billing page shows Free and Pro, current plan, **Upgrade** button | P0 |
| FR-7.2 | Upgrade goes to **Stripe Checkout**; return shows a success message | P0 |
| FR-7.3 | Plan changes recorded from **Stripe webhooks** only (signature-verified, idempotent) | P0 |
| FR-7.6 | Limits enforced server-side, with an upgrade prompt when hit | P0 |
| FR-7.4 | Pro users see their subscription and renewal date and can manage it in the Stripe Customer Portal | P1 |
| FR-7.5 | When a subscription ends the user returns to Free; data is kept, over-limit creation blocked | P1 |

---

## 5. Pricing and limits

| | **Free** | **Pro** |
|---|---|---|
| Price | $0 | **$9.99 / month** |
| Spaces | 3 | 25 |
| Testimonials per space | 100 | 1,000 |
| Payment | — | Stripe Checkout (card) |

---

## 6. Non-functional requirements
| Area | Requirement |
|---|---|
| Security | Owners only ever see their own data; secrets kept out of source control; uploads validated; user text escaped everywhere (no XSS in inbox or embed) |
| Usability | Responsive on mobile and desktop, including the public form and embed |
| Performance | Inbox and dashboard respond in < 500 ms with 1,000 testimonials in a space; embed loads without layout jumps |
| Reliability | Stripe webhooks are retried by Stripe and processed exactly once |
| Quality | Integration tests per feature; each feature's acceptance criteria checked in a browser |
| Operability | Runs locally with one command each for API and client; README documents setup, including the Stripe CLI |

---

## 7. Technical approach
| Layer | Choice |
|---|---|
| Backend | ASP.NET Core Web API (.NET 10), controllers |
| Database | SQL Server (LocalDB in development), EF Core 10 with migrations |
| Auth | ASP.NET Core Identity, cookie session |
| Frontend | React 19 + TypeScript + Vite |
| Payments | Stripe Checkout, webhooks, Customer Portal (`Stripe.net`) |
| Embed | Script loader + iframe served by the API |
| Process | AI-DLC phases; each unit of work is an [OpenSpec](https://github.com/Fission-AI/OpenSpec) change (`openspec/`) |

Data model: [`data-model.md`](../aidlc-docs/inception/data-model.md).

### 7.1 Dependencies
Rule: Microsoft.* packages stay on the **10.0.x** line (11.x targets .NET 11). Versions below are the ones
installed today; ✅ = installed, ⏳ = added in the unit shown.

**API — NuGet** (`src/Testimonials.Api`)
| Package | Version | Purpose | Status |
|---|---|---|---|
| Microsoft.EntityFrameworkCore.SqlServer | 10.0.12 | Database access (SQL Server) | ✅ |
| Microsoft.EntityFrameworkCore.Design | 10.0.12 | Migrations (build-time only) | ✅ |
| Microsoft.AspNetCore.Identity.EntityFrameworkCore | 10.0.12 | Accounts, 2FA, passkeys | ✅ |
| Stripe.net | 53.2.0 | Checkout, webhooks, Customer Portal | ✅ |
| Microsoft.AspNetCore.OpenApi | 10.0.12 | API description in development | ✅ |
| System.Security.Cryptography.Pkcs | 10.0.15 | Pinned to fix a vulnerable version pulled in by SQL Server's client | ✅ |
| MailKit | latest | SMTP email outside development (dev logs emails instead) | ⏳ U1 |

**Tests — NuGet** (`tests/Testimonials.Api.Tests`)
| Package | Purpose | Status |
|---|---|---|
| xunit + test runner | Test framework | ⏳ U0 |
| Microsoft.AspNetCore.Mvc.Testing (10.0.x) | In-memory API for integration tests | ⏳ U0 |

**Client — npm** (`client/`)
| Package | Version | Purpose | Status |
|---|---|---|---|
| react, react-dom | 19.3.1 | UI | ✅ |
| vite, @vitejs/plugin-react | 8.4.0, 6.3.0 | Dev server and build | ✅ |
| typescript | 7.0.2 | Types | ✅ |
| oxlint | 1.96.0 | Linting | ✅ |
| react-router | latest | Routing | ⏳ U0 |
| @tanstack/react-query | latest | Fetching and caching API data | ⏳ U0 |
| tailwindcss, @tailwindcss/vite | latest | Styling, responsive layout, themes | ⏳ U0 |
| qrcode.react | latest | QR code when enabling 2FA | ⏳ U1 |
| recharts | latest | Dashboard time chart | ⏳ U6 |

**Built in — no package needed**
| Need | Provided by |
|---|---|
| Passkeys (FR-1.4) | ASP.NET Core Identity on .NET 10 + the browser's WebAuthn API; needs the newer Identity schema and a migration (U1) |
| Rate limiting (FR-3.8) | ASP.NET Core rate limiting middleware |
| Photo upload checks (FR-3.4) | File type (magic bytes) and size checks in code; ImageSharp avoided because of its licence |
| Carousel and masonry (FR-5.1) | CSS and a little TypeScript |
| Embed loader (FR-5.4) | Plain JavaScript file served by the API |

**Tools**
| Tool | Version | Purpose | Status |
|---|---|---|---|
| .NET SDK | 10.0.401 | Build and run the API | ✅ |
| Node.js | 22.22.3 | Client tooling (OpenSpec needs ≥ 22.20) | ✅ |
| SQL Server LocalDB | MSSQLLocalDB | Development database | ✅ |
| dotnet-ef | 10.0.8 → update to 10.0.12 | Migrations CLI | ✅ (update in U0) |
| OpenSpec CLI (`@fission-ai/openspec`) | 2.2.0 | Spec-driven workflow | ✅ |
| Playwright MCP server | latest | Browser checks and screenshots during verification | ⏳ U0 |
| Stripe CLI | latest | Forward webhooks to localhost (`stripe listen`) | ⏳ U7 |

**Assets:** a funny animated GIF the project is allowed to bundle (FR-3.6), added in U3.

---

## 8. Release plan
Delivered in units of work using the AI-DLC workflow (plan → approve → implement → verify).
Detail: [`units-of-work.md`](../aidlc-docs/inception/units-of-work.md).

| Milestone | Units | Outcome |
|---|---|---|
| M1 Foundation & accounts | U0, U1 | App shell, sign-up/login with all security features |
| M2 Collect | U2, U3 | Spaces and public submission working end-to-end |
| M3 Curate & display | U4, U5, U6 | Inbox, embed builder, dashboard |
| M4 Monetise | U7 | Stripe upgrade and subscription management |
| M5 Ship | — | README, screenshots / recording, reflection |

---

## 9. Risks
| Risk | Mitigation |
|---|---|
| Passkeys with a separate React front end are more work than other auth features | Built last within U1 (P1); verify the .NET 10 Identity API in U1's plan |
| Embed breaks on host sites (CSS clashes, sizing) | Iframe isolation + postMessage auto-resize; test on a plain HTML page on another origin |
| Webhooks not reachable in local development | Stripe CLI `stripe listen` forwards events; documented in README |
| Plan state drifts from Stripe | Stripe is the source of truth; plan derived from the stored subscription status |
| Scope creep toward the full reference product | Non-goals in §1.4; changes go through the audit log |

---

## 10. Decisions (resolved 2026-12-01)
| # | Question | Decision |
|---|---|---|
| Q1 | "Missionary style" in the brief | **Masonry** layout |
| Q2 | Pro billing interval | **Monthly** |
| Q3 | What is the "wall of love"? | Testimonials marked with ♥, shown in embeds. No separate public wall page in v1 |
| Q4 | "Social links" | One URL field |
| Q5 | When a space hits its limit | Public form stops accepting new testimonials |
| Q6 | Extra fields from the reference product | Add **Job title** as an optional predefined field |
| Q7 | Product name | Working name "Testimonials" |

---

## 11. Glossary
| Term | Meaning |
|---|---|
| **Space** | A collection page for one product or campaign, with its own link, fields and theme |
| **Ask** | The prompt or question customers answer on the public page |
| **Favorite** | Owner's pick; pinned to the top of the inbox and embed |
| **Wall of love** | Testimonials the owner hearts to show publicly in embeds |
| **Hidden** | Kept in the inbox but never shown publicly |
| **Embed / widget** | Snippet that displays testimonials on an external website |
