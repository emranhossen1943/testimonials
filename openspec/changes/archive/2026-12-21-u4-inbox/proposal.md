# Proposal

**Unit:** U4 Inbox · **Covers:** FR-4.1 to FR-4.4, US-7, US-8
([requirements](../../../../aidlc-docs/inception/requirements.md), [stories](../../../../aidlc-docs/inception/user-stories.md))

## Why

Testimonials arrive but owners can't see them. They need to read them and choose what the public gets to see.

## What Changes

- An inbox per space with every testimonial, favorites first, with filters.
- A star for favorites and a heart for the wall of love.
- A ⋯ menu to edit, hide or show again, and delete.

### Out of scope
- Replying, tags, search, bulk actions and export. Embeds themselves (U5).

## Capabilities

### New Capabilities
- `inbox`: reading and curating the testimonials of a space.

### Modified Capabilities

None.

## Impact
- **API:** `Inbox/InboxController.cs`. No schema change.
- **Client:** inbox page and a link to it from each space.
