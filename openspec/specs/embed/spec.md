# embed Specification

## Purpose

Lets owners show their best testimonials on any website, styled to fit it, by pasting one snippet once.

## Requirements

### Requirement: Widgets
The system SHALL let owners create, change and delete any number of widgets for their own spaces, each with a name, layout,
dark mode, animation, background colour and rating setting.

#### Scenario: Invalid settings (US-9 AC1)
- **WHEN** a widget is saved without a name, with an unknown layout or with a colour that isn't `#RRGGBB`
- **THEN** it is refused with the reason

#### Scenario: Someone else's space (US-9 AC1)
- **WHEN** a user asks for, changes or deletes a widget of another owner's space
- **THEN** the system answers as if it doesn't exist

#### Scenario: Deleting the space (US-9 AC4)
- **WHEN** a space is deleted
- **THEN** its widgets are deleted too

### Requirement: Live preview
The system SHALL preview a widget with the space's real testimonials and update it on every change, before saving.

#### Scenario: Changing a setting (US-9 AC1)
- **WHEN** the owner changes the layout, dark mode, animation, background or rating setting
- **THEN** the preview changes at once, and websites keep showing the saved settings

#### Scenario: Nothing to show yet (US-9 AC1)
- **WHEN** no testimonial of the space is on the wall of love
- **THEN** the owner reads how to add one instead of seeing an empty preview

### Requirement: Snippets
The system SHALL offer a script snippet and an iframe snippet for every saved widget.

#### Scenario: Copying (US-9 AC2)
- **WHEN** the owner copies either snippet
- **THEN** the clipboard holds code that shows that widget

### Requirement: Embedded content
The system SHALL show exactly the testimonials that are on the wall of love and not hidden, favorites first and then newest
first, to anyone and on any website, and SHALL never reveal customer emails.

#### Scenario: On another website (US-9 AC3)
- **WHEN** the script snippet is on a plain page of another origin
- **THEN** the testimonials appear there, as wide as their container and as high as their content, without scrollbars

#### Scenario: Hidden testimonial (US-8 AC3)
- **WHEN** a testimonial on the wall of love is hidden
- **THEN** no embed shows it

#### Scenario: Ratings off (US-9 AC1)
- **WHEN** the widget doesn't show ratings
- **THEN** the embed neither shows nor receives them

#### Scenario: Several widgets on a page (US-9 AC3)
- **WHEN** a page has more than one snippet
- **THEN** each widget appears where its snippet is

#### Scenario: Deleted widget (US-9 AC4)
- **WHEN** a page still has the snippet of a deleted widget
- **THEN** the page works as before and shows nothing in its place

### Requirement: Settings apply everywhere
The system SHALL apply saved settings to every website that shows the widget without a new snippet.

#### Scenario: Changing a widget later (US-9 AC4)
- **WHEN** the owner saves new settings
- **THEN** websites show them on the next page load

### Requirement: Frame protection
Outside development the system SHALL let other websites frame embeds only, never the rest of the app.

#### Scenario: Framing pages (US-9 AC3)
- **WHEN** another site frames an embed or any other page of the app
- **THEN** the embed is shown and the other page is refused by the browser
