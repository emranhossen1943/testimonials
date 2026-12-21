# Design

## Context
The table and rules are fixed in [data-model.md](../../../../docs/data-model.md) §3.4 and §5.

## Goals / Non-Goals
**Goals:** the server enforces every rule on its own; photos can move to cloud storage later.
**Non-Goals:** resizing photos, spam detection.

## Data, endpoints and access checks
**Entity:** `Testimonial`, with a check constraint on `Rating`. **Migration:** `AddTestimonials`.

| Endpoint | Auth | Check |
|---|---|---|
| `GET /api/public/spaces/{slug}` | Anonymous | Returns public settings and whether it accepts testimonials |
| `POST /api/public/spaces/{slug}/testimonials` (form data) | Anonymous | Rate limit, field rules, **testimonial limit** |
| `GET /api/public/photos/{key}` | Anonymous | Key format only; keys can't be guessed |

## Decisions
1. **Same lock pattern as spaces:** count and insert happen under a lock per space, so a full space stays full.
2. **`IPhotoStorage` writes to a folder outside anything served directly.** The key is random and made by the server; the
   customer's file name is never used.
3. **File type comes from the first bytes.** No image library, so no licence or decoder risk.
4. **A photo is deleted if saving the testimonial fails**, and deleting a space deletes photos after the database commit.
5. **The thank-you GIF is our own drawing**, so there are no rights to clear. People who prefer reduced motion get a still.
6. **The rate limit is 5 per minute per IP address**, configurable. Behind a proxy, forwarded headers must be set up first,
   or everyone shares one limit.

## Risks / Trade-offs
- [Photos keep their metadata, such as location] → Accepted in the data model (Q10); photos are stored as uploaded.
- [People behind one office address share the limit] → 5 a minute is far above normal use.
