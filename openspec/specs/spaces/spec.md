# spaces Specification

## Purpose

Lets owners set up the pages where customers leave testimonials, share them through a stable link, and manage them within
their plan.

## Requirements

### Requirement: Create a space
The system SHALL let an owner create a space with a title, an optional subtitle, an ask, a theme and a rating toggle.

#### Scenario: Locked fields (US-4 AC1)
- **WHEN** an owner opens the form for a new space
- **THEN** they can enter title, subtitle and ask, and Name and Email are shown as always required

#### Scenario: Theme and rating with a preview (US-4 AC3)
- **WHEN** the owner picks one of the 4 themes or switches ratings
- **THEN** a preview of the public page shows the change straight away

### Requirement: Optional fields
The system SHALL let each space turn job title, company, social link and photo off, optional or required.

#### Scenario: Configuring fields (US-4 AC2)
- **WHEN** the owner makes job title required and company optional and saves
- **THEN** the space keeps exactly those settings

### Requirement: Public link
The system SHALL give each space a unique readable link made from its title, and SHALL keep it when the title changes.

#### Scenario: Success page (US-4 AC4)
- **WHEN** a space is created
- **THEN** a success page shows its public link with a working copy button

#### Scenario: Same title twice (US-4 AC4)
- **WHEN** a second space gets a title that is already used
- **THEN** its link gets a number at the end

#### Scenario: Renaming (US-5 AC1)
- **WHEN** the owner changes the title only
- **THEN** the link stays the same

#### Scenario: Changing the link (US-5 AC1)
- **WHEN** the owner edits the link
- **THEN** they are warned that the old link stops working, and a link that is taken is refused

### Requirement: Edit and delete spaces
The system SHALL let owners edit and delete only their own spaces, and SHALL require a recent password to delete.

#### Scenario: Editing (US-5 AC1)
- **WHEN** an owner saves a change
- **THEN** the space shows the new values everywhere

#### Scenario: Deleting (US-5 AC2)
- **WHEN** an owner deletes a space and confirms their password
- **THEN** the space and everything in it is gone

#### Scenario: Someone else's space (US-5 AC1)
- **WHEN** a person requests, changes or deletes a space they don't own
- **THEN** the answer is 404, as if it didn't exist

### Requirement: Space limit
The system SHALL refuse new spaces beyond the owner's plan: 3 on Free and 25 on Pro.

#### Scenario: Fourth space on Free (US-5 AC3)
- **WHEN** a Free owner with 3 spaces creates another
- **THEN** it is refused with a prompt to upgrade

#### Scenario: Many requests at once (US-5 AC3)
- **WHEN** a Free owner sends several create requests at the same moment
- **THEN** they never end up with more than 3 spaces
