# Proposal

**Unit:** U2 Spaces · **Covers:** FR-2.1 to FR-2.7, FR-7.6 (spaces), US-4, US-5
([requirements](../../../../aidlc-docs/inception/requirements.md), [stories](../../../../aidlc-docs/inception/user-stories.md))

## Why

A space is what an owner shares with customers. Submission, inbox, embeds and the dashboard all depend on it.

## What Changes

- Create, list, edit and delete spaces: title, subtitle, ask, optional fields, rating toggle and theme, with a preview.
- A success page with the public link and a copy button.
- A readable link that survives renames and can be changed on purpose.
- Plan limits in one service, with the space limit enforced: 3 on Free, 25 on Pro.

### Out of scope
- The working public page and testimonials (U3), and paying for Pro (U7).

## Capabilities

### New Capabilities
- `spaces`: collection pages an owner configures and shares, and how many they can have.

### Modified Capabilities

None.

## Impact
- **API:** `Spaces/`, `Plans/`, migration `AddSpaces` (tables `Spaces` and `Subscriptions`).
- **Client:** spaces list, space form, success page, theme definitions.
