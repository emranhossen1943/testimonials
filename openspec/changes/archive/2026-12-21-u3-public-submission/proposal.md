# Proposal

**Unit:** U3 Public submission · **Covers:** FR-3.1 to FR-3.8, US-6
([requirements](../../../../aidlc-docs/inception/requirements.md), [stories](../../../../aidlc-docs/inception/user-stories.md))

## Why

This is the page customers use. Without it the product collects nothing.

## What Changes

- A public page at `/s/{link}` with the space's title, subtitle, ask, theme and exactly its configured fields.
- Submitting without an account, with an optional photo, a rating and consent for sharing on social media.
- A funny thank-you with a bundled animated GIF.
- A friendly message when the space is full, and a rate limit against spam.

### Out of scope
- Managing what was submitted (U4) and showing it publicly (U5). CAPTCHAs, spam filtering and video.

## Capabilities

### New Capabilities
- `submission`: customers leaving a testimonial on a space's public page.

### Modified Capabilities

None.

## Impact
- **API:** `Submissions/`, photo storage, migration `AddTestimonials`. Deleting a space now also deletes its photos.
- **Client:** public page and thank-you, `thank-you.gif`.
