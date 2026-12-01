# Data Model — Testimonials (Inception)

Status: **Approved 2026-12-01**. EF Core 10 + SQL Server. Identity tables (`AspNet*`) are managed by
ASP.NET Core Identity and are not repeated here, except where we extend them.

## ER diagram
```mermaid
erDiagram
    AppUser ||--o| Subscription : has
    AppUser ||--o{ Space : owns
    Space ||--|{ SpaceField : "configures"
    Space ||--o{ Testimonial : collects
    Space ||--o{ EmbedWidget : "is shown by"

    AppUser {
        string Id PK "Identity"
        string Email "Identity"
        string StripeCustomerId "nullable, unique"
        datetime CreatedAt
    }
    Subscription {
        int Id PK
        string UserId FK "unique"
        string StripeSubscriptionId "unique"
        string Status "active, past_due, canceled, ..."
        datetime CurrentPeriodEnd
        bool CancelAtPeriodEnd
        datetime UpdatedAt
    }
    Space {
        int Id PK
        string OwnerId FK
        string Slug "unique, public URL"
        string Title
        string Subtitle "nullable"
        string Ask
        string Theme "Light | Dark | Sunset | Ocean"
        bool CollectRating
        datetime CreatedAt
        datetime UpdatedAt
    }
    SpaceField {
        int Id PK
        int SpaceId FK
        string Key "Name | Email | JobTitle | Company | SocialLink | Photo"
        bool Enabled
        bool Required
        int SortOrder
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
        string PhotoPath "nullable"
        bool ConsentToShare
        bool IsFavorite
        bool IsOnWallOfLove
        bool IsHidden
        datetime CreatedAt
        datetime UpdatedAt
    }
    EmbedWidget {
        guid Id PK "public id used in embed URL"
        int SpaceId FK
        string Layout "Masonry | Carousel"
        bool DarkMode
        string Animation "None | Fade | Slide"
        string BackgroundColor "#RRGGBB"
        bool ShowRating
        datetime UpdatedAt
    }
    ProcessedStripeEvent {
        string EventId PK "Stripe evt_ id, for idempotency"
        string Type
        datetime ProcessedAt
    }
```

## Rules and constraints
| Rule | Where enforced |
|---|---|
| `Space.Slug` unique; generated from title, suffixed on clash | unique index + service |
| Every space has 6 `SpaceField` rows; Name and Email always `Enabled = Required = true` | created with space; API rejects changes to locked fields |
| `(SpaceId, Key)` unique in `SpaceField` | unique index |
| `Rating` is null when the space doesn't collect ratings, else 1–5 | API validation |
| Required fields on submission come from the space's `SpaceField` rows | API validation (not just client) |
| Embed shows `IsOnWallOfLove && !IsHidden`, ordered `IsFavorite desc, CreatedAt desc` | embed query |
| Plan is **derived**: Pro if `Subscription.Status in (active, trialing, past_due)`, else Free | `PlanLimits` service |
| Free: 3 spaces, 100 testimonials/space. Pro: 25 spaces, 1,000/space | `PlanLimits` service |
| Deleting a space cascades to its fields, testimonials, widgets (and photo files) | FK cascade + service |
| A Stripe event id is processed at most once | `ProcessedStripeEvent` PK |

## Indexes
- `Space(OwnerId)`, `Space(Slug)` unique
- `Testimonial(SpaceId, CreatedAt)` — inbox, dashboard chart
- `Testimonial(SpaceId, IsOnWallOfLove, IsHidden)` — embed
- `Subscription(UserId)` unique, `Subscription(StripeSubscriptionId)` unique

## Notes
- **Passkeys:** the current `InitialIdentity` migration has no passkey table. U1 must turn on the Identity
  schema version that includes passkeys (.NET 10) and add a migration — verify the exact API in U1's plan.
- **Password confirmation (FR-1.5)** needs no table: the confirmation time is stored as a claim in the auth cookie.
- **Unique customers** (dashboard) = distinct `CustomerEmail` per owner, case-insensitive.
- Photos are stored on disk under `uploads/` (outside `wwwroot`, served through an endpoint) with a random file name.
