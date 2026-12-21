# Design

## Context
All columns exist since U3. Rules are in [data-model.md](../../../../docs/data-model.md) §5.

## Goals / Non-Goals
**Goals:** quick with 1,000 testimonials. **Non-Goals:** live updates while the page is open.

## Data, endpoints and access checks
**Entities and migration:** none.

| Endpoint (under `/api/spaces/{spaceId}/testimonials`) | Auth | Check |
|---|---|---|
| `GET ?filter=&skip=` — 20 at a time, plus the total | Signed in | Owner only |
| `PATCH /{id}` — any of `isFavorite`, `isOnWallOfLove`, `isHidden` | Signed in | Owner only |
| `PUT /{id}`, `DELETE /{id}`, `DELETE /{id}/photo` | Signed in | Owner only |

**Plan limits:** none enforced here; deleting frees a place because limits count what is stored.

## Decisions
1. **One query is the base of every endpoint:** testimonials joined to spaces the user owns. Nothing can skip the check.
2. **Only the flags that are sent change**, so two open tabs don't undo each other's work.
3. **Pages of 20 with "Show more"** keep the page quick with 1,000 testimonials and photos.
4. **The social link is checked again on edit** with the same rule as on submission.

## Risks / Trade-offs
- [New testimonials between two pages shift the list by one] → Worst case one repeats or is missed until a reload.
