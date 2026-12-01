# Data Model — Testimonials

| | |
|---|---|
| **Status** | Approved v1.0 (2026-12-01) |
| **Source** | [`PRD.md`](PRD.md); designed through a 13-question interview (decision log in §8) |
| **Stack** | EF Core 10 + SQL Server; ASP.NET Core Identity for accounts |

---

## 1. Sample world
Used throughout this document to explain and check decisions.

| User | Business | Plan |
|---|---|---|
| **Alice** | Sweet Crumbs Bakery | Free (no subscription) |
| **Bilal** | Pixel Forge (web agency) | Pro (Stripe subscription `active`) |

| Space | Owner | Rating | Job title | Company | Social link | Photo | Theme |
|---|---|---|---|---|---|---|---|
| Wedding Cakes | Alice | on | Off | Off | Off | Optional | Sunset |
| Baking Classes | Alice | off | Off | Off | Off | Off | Light |
| Client Projects | Bilal | on | Required | Required | Optional | Off | Dark |
| SaaS Starter Kit | Bilal | on | Off | Optional | Off | Off | Ocean |

| # | Space | Customer | Email | Rating | ★ | ♥ | Hidden | Consent |
|---|---|---|---|---|---|---|---|---|
| T1 | Wedding Cakes | Maya | maya@mail.example | 5 | | ♥ | | yes |
| T2 | Wedding Cakes | Omar | omar@mail.example | 4 | | | | no |
| T11 | Wedding Cakes | Maya R. | maya@mail.example | — (rating was off) | | | | yes |
| T12 | Wedding Cakes | Omar | omar@mail.example | 3 | | | | yes |
| T3 | Baking Classes | Maya R. | maya@mail.example | — | | | | yes |
| T4 | Baking Classes | Lena | lena@mail.example | — | | ♥ | | yes |
| T5 | Client Projects | Sara | sara@acme.example | 5 | ★ | ♥ | | yes |
| T6 | Client Projects | Tom | tom@globex.example | 3 | | | | no |
| T9 | Client Projects | Priya | priya@initech.example | 5 | | ♥ | | yes |
| T10 | Client Projects | Jon | jon@umbrella.example | 4 | ★ | ♥ | hidden | yes |
| T7 | SaaS Starter Kit | Maya Rahman | Maya@Mail.example | 5 | | ♥ | | yes |
| T8 | SaaS Starter Kit | Ken | ken@dev.example | 4 | | | | yes |

---

## 2. Entity-relationship diagram

```mermaid
erDiagram
    AppUser ||--o| Subscription : "has 0..1"
    AppUser ||--o{ Space : owns
    Space ||--o{ Testimonial : collects
    Space ||--o{ EmbedWidget : "displayed by"

    AppUser {
        string Id PK "Identity"
        string Email "Identity"
        string StripeCustomerId "nullable, unique when set"
    }
    Subscription {
        int Id PK
        string UserId FK "unique"
        string StripeSubscriptionId "unique"
        string Status "Stripe status"
        datetime CurrentPeriodEnd
        bool CancelAtPeriodEnd
        datetime CreatedAt
        datetime UpdatedAt
    }
    Space {
        int Id PK
        string OwnerId FK
        string Slug "unique, public"
        string Title
        string Subtitle "nullable"
        string Ask
        string Theme "Light | Dark | Sunset | Ocean"
        bool CollectRating
        string JobTitleField "Off | Optional | Required"
        string CompanyField "Off | Optional | Required"
        string SocialLinkField "Off | Optional | Required"
        string PhotoField "Off | Optional | Required"
        datetime CreatedAt
        datetime UpdatedAt
    }
    Testimonial {
        int Id PK
        int SpaceId FK
        string Text
        int Rating "nullable, 1-5"
        string CustomerName
        string CustomerEmail
        string JobTitle "nullable"
        string Company "nullable"
        string SocialUrl "nullable"
        string PhotoKey "nullable"
        bool ConsentToShare
        bool IsFavorite
        bool IsOnWallOfLove
        bool IsHidden
        datetime CreatedAt
        datetime UpdatedAt
    }
    EmbedWidget {
        guid Id PK "public id"
        int SpaceId FK
        string Name
        string Layout "Masonry | Carousel"
        bool DarkMode
        string Animation "None | Fade | Slide"
        string BackgroundColor "#RRGGBB"
        bool ShowRating
        datetime CreatedAt
        datetime UpdatedAt
    }
    StripeEvent {
        string EventId PK "Stripe evt_ id"
        string Type
        datetime StripeCreatedAt
        datetime ReceivedAt
        datetime ProcessedAt "nullable"
        string Error "nullable"
    }
```

`StripeEvent` has no foreign key: it is a log of webhook deliveries. Processing an event re-fetches the
subscription from Stripe and updates `Subscription`.
ASP.NET Core Identity also owns its standard `AspNet*` tables, including the passkey table (enabled in U1).

---

## 3. Tables

Conventions: all timestamps are UTC `datetime2`. Text people type is `nvarchar` (Unicode: Bangla names,
emoji); codes and identifiers are `varchar`. All text is trimmed; required text cannot be blank.
Content is stored as plain text, never HTML, and escaped wherever it is displayed (inbox, public page, embed).

### 3.1 AppUser (extends Identity `IdentityUser`)
| Column | Type | Null | Rules |
|---|---|---|---|
| *(Identity columns)* | | | Id, Email, PasswordHash, TwoFactorEnabled, … |
| StripeCustomerId | varchar(255) | yes | Created at first checkout, reused for later ones; unique when set |

### 3.2 Subscription
| Column | Type | Null | Rules |
|---|---|---|---|
| Id | int identity | no | PK |
| UserId | nvarchar(450) | no | FK → AppUser; **unique** (one row per user, overwritten on resubscribe) |
| StripeSubscriptionId | varchar(255) | no | unique |
| Status | varchar(32) | no | Stripe's status value as received (`active`, `trialing`, `past_due`, `canceled`, …) |
| CurrentPeriodEnd | datetime2 | no | Renewal / access-end date shown on Billing |
| CancelAtPeriodEnd | bit | no | true → billing shows "Pro until {CurrentPeriodEnd}" |
| CreatedAt, UpdatedAt | datetime2 | no | UTC |

### 3.3 Space
| Column | Type | Null | Rules |
|---|---|---|---|
| Id | int identity | no | PK; internal only |
| OwnerId | nvarchar(450) | no | FK → AppUser |
| Slug | varchar(60) | no | **unique**; 3–60 chars `a-z 0-9 -`; from title at creation, `-2`, `-3`… on clash; survives renames; owner may edit (with warning) |
| Title | nvarchar(100) | no | |
| Subtitle | nvarchar(200) | yes | |
| Ask | nvarchar(500) | no | The question customers answer |
| Theme | varchar(20) | no | `Light` (default), `Dark`, `Sunset`, `Ocean`; unknown → render as Light |
| CollectRating | bit | no | Controls the form only |
| JobTitleField | varchar(20) | no | `Off` (default), `Optional`, `Required` |
| CompanyField | varchar(20) | no | same |
| SocialLinkField | varchar(20) | no | same |
| PhotoField | varchar(20) | no | same |
| CreatedAt, UpdatedAt | datetime2 | no | UTC |

Name and Email are always shown and required, so they have no setting.

### 3.4 Testimonial
| Column | Type | Null | Rules |
|---|---|---|---|
| Id | int identity | no | PK; internal only |
| SpaceId | int | no | FK → Space (cascade delete) |
| Text | nvarchar(2000) | no | |
| Rating | tinyint | yes | 1–5 (check constraint). Required on submit while `CollectRating`; ignored (stored null) while off. Owner can change an existing rating but not add one |
| CustomerName | nvarchar(100) | no | |
| CustomerEmail | nvarchar(256) | no | Valid email; stored as typed, compared case-insensitively |
| JobTitle | nvarchar(100) | yes | Required / allowed per `Space.JobTitleField` |
| Company | nvarchar(100) | yes | per `Space.CompanyField` |
| SocialUrl | nvarchar(300) | yes | per `Space.SocialLinkField`; absolute `http://` or `https://` only |
| PhotoKey | varchar(64) | yes | per `Space.PhotoField`; server-generated `{guid}.{jpg|png|webp}`; owner can remove, not replace |
| ConsentToShare | bit | no | Default false; true only if the customer ticks the box |
| IsFavorite | bit | no | Default false; affects order only |
| IsOnWallOfLove | bit | no | Default false |
| IsHidden | bit | no | Default false; always wins over the wall of love |
| CreatedAt, UpdatedAt | datetime2 | no | UTC |

### 3.5 EmbedWidget
| Column | Type | Null | Rules |
|---|---|---|---|
| Id | uniqueidentifier | no | PK; random GUID; used in `/embed/{id}` |
| SpaceId | int | no | FK → Space (cascade delete) |
| Name | nvarchar(60) | no | Owner's label, e.g. "Homepage grid" |
| Layout | varchar(20) | no | `Masonry`, `Carousel` |
| DarkMode | bit | no | |
| Animation | varchar(20) | no | `None`, `Fade`, `Slide` |
| BackgroundColor | char(7) | no | `#RRGGBB` |
| ShowRating | bit | no | |
| CreatedAt, UpdatedAt | datetime2 | no | UTC |

No plan limit on widgets. A deleted widget's snippet renders nothing and does not break the host page.

### 3.6 StripeEvent
| Column | Type | Null | Rules |
|---|---|---|---|
| EventId | varchar(255) | no | PK (Stripe `evt_…` id) |
| Type | varchar(100) | no | e.g. `customer.subscription.updated` |
| StripeCreatedAt | datetime2 | no | From the event |
| ReceivedAt | datetime2 | no | When our endpoint got it |
| ProcessedAt | datetime2 | yes | Set on success |
| Error | nvarchar(2000) | yes | Set on failure |

The payload is not stored (Stripe's dashboard keeps it).

---

## 4. Relationships and delete behaviour
| Relationship | On delete |
|---|---|
| AppUser 1 — 0..1 Subscription | Cascade |
| AppUser 1 — * Space | Restrict (account deletion is not in v1) |
| Space 1 — * Testimonial | Cascade; photo files deleted after the database commit |
| Space 1 — * EmbedWidget | Cascade |

All deletes are **hard deletes** (no soft delete, no trash). Testimonial delete is guarded by a confirm dialog;
space delete by password confirmation (FR-1.5).

---

## 5. Business rules derived from the model
| Rule | Definition |
|---|---|
| **Plan** | Pro if the user's `Subscription.Status` ∈ {`active`, `trialing`, `past_due`}; otherwise Free (including no row) |
| **Limits** | Free: 3 spaces, 100 testimonials / space. Pro: 25 spaces, 1,000 / space |
| **Limit counting** | Spaces the owner has now; testimonials stored in the space now, hidden included. Deleting frees room |
| **At the limit** | Public form stops accepting; creating a space is refused with an upgrade prompt |
| **Embed content** | `IsOnWallOfLove AND NOT IsHidden`, ordered `IsFavorite DESC, CreatedAt DESC` |
| **Inbox order** | `IsFavorite DESC, CreatedAt DESC`; filters: All / Favorites / Wall of love / Hidden |
| **New testimonial** | All curation flags false; consent as ticked |
| **Unique customers** | Distinct `LOWER(CustomerEmail)` across one owner's spaces |
| **Average rating** | Mean of non-null ratings; "—" when none |
| **Dashboard chart** | Browser sends its IANA time zone; server groups `CreatedAt` in that zone (UTC fallback); weeks start Monday; empty buckets = 0; all-time defaults to monthly |
| **Public identifiers** | Only `Space.Slug` and `EmbedWidget.Id`; integer ids only in authenticated owner APIs with ownership checks |
| **Webhooks** | Already-processed `EventId` → 200 and skip. Otherwise re-fetch the subscription from Stripe, upsert by `UserId`, set `ProcessedAt`; on failure store `Error` and return 500 so Stripe retries |
| **Photos** | Stored on disk under `uploads/` (outside the public folder, git-ignored) behind `IPhotoStorage`; served by `GET /api/public/photos/{key}` with long cache; type checked from file contents, ≤ 2 MB, stored as uploaded |

---

## 6. Indexes
| Index | Purpose |
|---|---|
| `Space(Slug)` unique | Public page lookup |
| `Space(OwnerId)` | Owner's space list, limit check |
| `Testimonial(SpaceId, CreatedAt)` | Inbox, dashboard chart, limit count |
| `Testimonial(SpaceId, IsOnWallOfLove, IsHidden)` | Embed query |
| `EmbedWidget(SpaceId)` | Widget list |
| `Subscription(UserId)` unique | Plan lookup |
| `Subscription(StripeSubscriptionId)` unique | Webhook upsert |
| `AppUser(StripeCustomerId)` unique, filtered (not null) | Checkout reuse |

---

## 7. Model checked against the sample world
| Check | Result |
|---|---|
| Alice's plan | No subscription → **Free**; 2 / 3 spaces |
| Bilal's plan | `active` → **Pro**; 2 / 25 spaces |
| Alice's unique customers | Maya, Omar, Lena → **3** (Maya counted once across both spaces) |
| Bilal's unique customers | Sara, Tom, Priya, Jon, Maya, Ken → **6** (Maya is counted separately per owner) |
| Client Projects embed | T5 (★, first), then T9. T10 hidden, T6 not hearted |
| Wedding Cakes average rating | T1 5, T2 4, T12 3; T11 has none → **4.0** |
| Alice hides then unhides a hearted testimonial | Returns with its heart and star intact |
| Bilal cancels; `deleted` arrives before a delayed `updated` | Both re-fetch → `canceled` → **Free**, order irrelevant |
| Alice at 100 testimonials deletes 10 spam | 90 stored → form accepts 10 more |
| Alice renames "Wedding Cakes" | Slug stays `wedding-cakes`; printed links keep working |

---

## 8. Decision log
| # | Question | Decision | Why |
|---|---|---|---|
| Q1 | Where does the plan live? | Derived from a `Subscription` table mirroring Stripe; user holds `StripeCustomerId` | Stripe stays the source of truth; renewal / cancel state for Billing comes free; no timers |
| Q2 | Customer table or on the testimonial? | On each testimonial; no `Customer` table | No customer accounts; edits stay per testimonial; unique customers = distinct emails |
| Q3 | Field settings storage | Four `Off/Optional/Required` columns on `Space` | Fixed field list; impossible to be "required but off"; one-row form load |
| Q4 | Favorite / wall of love / hidden | Three independent flags | Hide is a reversible pause that keeps curation; hidden always wins |
| Q5 | Widgets per space | Many `EmbedWidget` rows, random GUID ids, owner-facing name | Auto-synced embeds only work if each embed has its own settings |
| Q6 | Public link | Slug from title once, survives renames, owner-editable with warning, no redirect table | Printed links keep working; branded links possible; minimal tables |
| Q7 | Delete and limits | Hard delete; limits count what is stored now (hidden included); space delete cascades | Real removal for customers; spam cleanup frees room |
| Q8 | Theme storage | Text column with the theme name; styles in client code | A theme is presentation; nothing gained from a table |
| Q9 | Rating when toggled | Keep stored ratings; toggle only controls the form; required while on; owner can't invent one | No data loss; honest averages; display handled by widget `ShowRating` |
| Q10 | Photo storage | Files on disk behind `IPhotoStorage`; `PhotoKey` on the testimonial | Keeps the database small and embeds fast; easy move to cloud later |
| Q11 | Stripe webhooks | `StripeEvent` log for de-duplication + re-fetch from Stripe on each event | Exactly-once, order-independent, debuggable |
| Q12 | Time and chart days | UTC storage; group in the viewer's browser time zone | Bars match the viewer's calendar; nothing to configure |
| Q13 | Sizes and validation | Lengths and rules in §3; Unicode for user text; plain text escaped on output; http(s) URLs only | Correct non-English text; XSS-safe inbox and embed |

### Changes from the Inception draft
1. `SpaceField` table replaced by four field-setting columns on `Space` (Q3).
2. `PhotoPath` renamed `PhotoKey` (Q10).
3. `ProcessedStripeEvent` replaced by `StripeEvent` with receive / process / error columns (Q11).
4. `EmbedWidget` gains `Name` and `CreatedAt` (Q5).
5. Column sizes and validation rules defined (Q13).
