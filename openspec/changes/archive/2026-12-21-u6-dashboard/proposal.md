# Proposal

**Unit:** U6 Dashboard · **Covers:** FR-6.1 to FR-6.5, US-10
([requirements](../../../../aidlc-docs/inception/requirements.md), [stories](../../../../aidlc-docs/inception/user-stories.md))

## Why

Owners need to see at a glance whether collecting works, and how close they are to their plan's limits.

## What Changes

- Counters for testimonials, unique customers, average rating, wall of love and spaces, for all spaces or one.
- A chart of testimonials over time, per day, week or month, for 7, 30 or 90 days or all time.
- Usage against the plan's limits, quick links to each space, and an upgrade banner on Free.

### Out of scope
- Page views, conversion rates, exports and email reports.

## Capabilities

### New Capabilities
- `dashboard`: numbers about what an owner has collected.

### Modified Capabilities

None.

## Impact
- **API:** `Dashboard/`. No schema change.
- **Client:** the dashboard page. New package: `recharts`.
