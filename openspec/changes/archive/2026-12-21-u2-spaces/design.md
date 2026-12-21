# Design

## Context
The model is fixed in [data-model.md](../../../../docs/data-model.md) §3.2, §3.3 and §5.

## Goals / Non-Goals
**Goals:** correct limits under concurrent requests; one definition of each theme.
**Non-Goals:** custom themes, redirects from old links.

## Data, endpoints and access checks
**Entities:** `Space`, `Subscription` (read here, written by U7). **Migration:** `AddSpaces`.

| Endpoint | Auth | Check |
|---|---|---|
| `GET /api/plan` | Signed in | Own plan and usage |
| `GET /api/spaces`, `GET /api/spaces/{id}` | Signed in | Owner only |
| `POST /api/spaces` | Signed in | **Space limit** |
| `PUT /api/spaces/{id}` | Signed in | Owner only |
| `DELETE /api/spaces/{id}` | Signed in + recent password | Owner only |

## Decisions
1. **`PlanLimits` is the only place that knows limits.** The plan is derived from the subscription status, never stored.
2. **A database lock per owner around "count, then insert".** Without it, parallel requests could all count 2 and all
   insert. `sp_getapplock` in the transaction is simpler than serializable isolation, which deadlocks here.
3. **Links are generated in code and guarded by a unique index.** A clash that slips through is retried. A title without
   Latin letters or digits, such as one in Bangla, gets `space-` plus random characters.
4. **Timestamps are set in `SaveChanges`** and read back as UTC, so no controller can forget them.
5. **Enums are stored and sent as text**; unknown values are refused.
6. **The preview uses the same component as the real public page** (U3), so they can't drift apart.
7. **404 for other people's spaces**, so ids reveal nothing.

## Risks / Trade-offs
- [Changing a link breaks printed ones] → Clear warning; accepted in the data model (Q6).
