# Design

## Context
The table and rules are fixed in [data-model.md](../../../../docs/data-model.md) §3.5 and §5.

## Goals / Non-Goals
**Goals:** a snippet that is pasted once and keeps working; a host page that never breaks because of us.
**Non-Goals:** custom CSS, paging, caching at the edge.

## Data, endpoints and access checks
**Entity:** `EmbedWidget`, deleted with its space. **Migration:** `AddEmbedWidgets`.

| Endpoint | Auth | Check |
|---|---|---|
| `GET, POST /api/spaces/{spaceId}/widgets` (`WidgetInput`, `WidgetDto`) | Signed in | Space belongs to the user, else 404 |
| `PUT, DELETE /api/spaces/{spaceId}/widgets/{id}` | Signed in | Same |
| `GET /api/spaces/{spaceId}/widgets/preview` (`EmbedTestimonialDto[]`) | Signed in | Same |
| `GET /api/public/widgets/{id}` (`PublicWidgetDto`) | Anonymous | Id can't be guessed; no ids, emails, consent or flags returned |

Plan limits don't apply to widgets.

## Decisions
1. **The id is `Guid.NewGuid()`, set in code.** EF would generate sequential values, and the id is the only thing that
   protects an unpublished widget.
2. **One query and one `EmbedView`** serve both the preview and the public page, so the preview can't drift from the result.
3. **Cards have their own surface.** Nothing is written on the background itself, so any colour stays readable. Dark mode
   changes the cards, not the background.
4. **`embed.js` starts with a frame of no height** and only trusts messages from its own frame and our origin. A widget that
   is gone never reports a height, so it leaves no gap.
5. **The embed page measures its content, not its window,** so the frame can shrink as well as grow.
6. **`main.tsx` picks the bundle.** A lazy embed route alone would still load the router with every page of the app first.
   Embeds now load React and the widget only.
7. **The API serves the client from its web root** (`wwwroot`, or `ASPNETCORE_WEBROOT`). Unknown `/api` routes stay 404.
   `frame-ancestors 'none'` goes on everything except `/embed/*`.
8. **Entrance animations wait until the embed is on screen,** since most sit below the fold. They are off for people who
   prefer reduced motion. The carousel never moves by itself.

## Risks / Trade-offs
- [Masonry uses CSS columns, so cards read down, then across] → Favorites still come first; no layout script needed.
- [A Pro space can put 1,000 testimonials on one page] → They're plain text, and photos load when needed.
- [Vite doesn't send the frame header] → It exists in production only and is covered by API tests.
