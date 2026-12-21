# inbox Specification

## Purpose

Lets owners read what customers submitted and decide what is highlighted, shown publicly, corrected or removed.

## Requirements

### Requirement: Read testimonials
The system SHALL show owners all testimonials of their own spaces with the submitter's details, text, rating, consent and
date.

#### Scenario: Card contents (US-7 AC1)
- **WHEN** an owner opens the inbox of a space
- **THEN** each card shows the name, email, other details given, text, rating if there is one, sharing consent and date

#### Scenario: Someone else's inbox (US-7 AC1)
- **WHEN** a person asks for testimonials of a space they don't own
- **THEN** the answer is 404

### Requirement: Order and filters
The system SHALL list favorites first, then newest first, and SHALL filter by favorites, wall of love and hidden.

#### Scenario: Favorites on top (US-7 AC2)
- **WHEN** an older testimonial is a favorite
- **THEN** it is listed above newer ones that aren't

#### Scenario: Filtering (US-7 AC2)
- **WHEN** the owner picks a filter
- **THEN** only matching testimonials are listed

### Requirement: Favorite and wall of love
The system SHALL let owners turn favorite and wall of love on and off independently.

#### Scenario: Toggling (US-8 AC1)
- **WHEN** the owner selects the star or the heart and reloads the page
- **THEN** the change is still there and the other setting is unchanged

### Requirement: Hide from public
The system SHALL let owners hide a testimonial and show it again without losing its star or heart.

#### Scenario: Hiding and showing again (US-8 AC2)
- **WHEN** a hearted favorite is hidden and later shown again
- **THEN** it is still hearted and a favorite

### Requirement: Edit
The system SHALL let owners correct the text, name, job title, company, social link and an existing rating, and remove the
photo.

#### Scenario: Editing (US-8 AC2)
- **WHEN** the owner saves a correction
- **THEN** the inbox shows it

#### Scenario: Rating that was never given (US-8 AC2)
- **WHEN** an owner tries to add a rating to a testimonial without one
- **THEN** it is refused

### Requirement: Delete
The system SHALL delete a testimonial and its photo for good, after the owner confirms.

#### Scenario: Deleting (US-8 AC2)
- **WHEN** the owner chooses delete and confirms
- **THEN** the testimonial and its photo are gone, and its place in the plan limit is free again
