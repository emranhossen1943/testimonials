# Design

## Context
Definitions of every number are in [data-model.md](../../../../docs/data-model.md) §5 and Q12.

## Goals / Non-Goals
**Goals:** numbers that match the owner's own calendar; under 500 ms with 1,000 testimonials in a space.
**Non-Goals:** precomputed statistics.

## Data, endpoints and access checks
**Entities and migration:** none.

| Endpoint | Auth | Check |
|---|---|---|
| `GET /api/dashboard?spaceId=` | Signed in | Own spaces only; another owner's space counts as empty |
| `GET /api/dashboard/chart?spaceId=&days=&density=&timeZone=` | Signed in | Same |

**Plan limits:** read from `GET /api/plan`, not enforced here.

## Decisions
1. **Group by day in code, not in SQL.** Browsers send names like `Asia/Dhaka`, which SQL Server doesn't know. Only the
   dates are loaded, at most 25,000.
2. **The grouping is a pure function** (`ChartBuckets`), so zones, Mondays and gaps are tested without a database.
3. **All time starts at the first testimonial** and defaults to months.
4. **Bars, not a line:** these are counts per period, and a line would suggest values between them.
5. **`recharts` loads only with the dashboard**, so customers on public pages never download it.

## Risks / Trade-offs
- [Partial first week or month] → Only days inside the range are counted, so the first bar can be low.
