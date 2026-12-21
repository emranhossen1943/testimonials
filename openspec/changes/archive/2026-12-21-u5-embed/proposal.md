# Proposal

**Unit:** U5 Embed · **Covers:** FR-5.1 to FR-5.6, US-9, US-8 AC3
([requirements](../../../../aidlc-docs/inception/requirements.md), [stories](../../../../aidlc-docs/inception/user-stories.md))

## Why

Testimonials only help when visitors of the owner's own website see them.

## What Changes

- A page per space to create, change and delete widgets, with a live preview of the real testimonials.
- Two snippets per widget: a script that sizes itself, and a plain iframe.
- A small public page at `/embed/{id}` that any website may show in a frame.
- Outside development the API serves the built client, and only embeds may be framed by other sites.

### Out of scope
- Choosing which testimonials are on the wall of love (U4), custom CSS, view statistics, autoplay.

## Capabilities

### New Capabilities
- `embed`: showing a space's wall of love on any website.

### Modified Capabilities

None.

## Impact
- **API:** `Embed/`, `Infrastructure/ClientHosting.cs`, migration `AddEmbedWidgets`. Publishing also builds the client.
- **Client:** embed builder, `EmbedView`, public embed page as its own small bundle, `public/embed.js`.
