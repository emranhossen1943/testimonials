# submission Specification

## Purpose

Lets customers leave a testimonial on a space's public page quickly, without an account, and only with the details the
owner asked for.

## Requirements

### Requirement: Public collection page
The system SHALL show a space's public page to anyone with the link, using the space's texts and theme.

#### Scenario: Opening the page (US-6 AC1)
- **WHEN** a customer opens the public link
- **THEN** they see the title, subtitle, ask and theme without signing in

#### Scenario: Unknown link (US-6 AC1)
- **WHEN** someone opens a link that doesn't exist
- **THEN** they see that the page wasn't found

### Requirement: Configured fields
The system SHALL ask for exactly the fields the space has on, and SHALL refuse a submission that misses a required one.

#### Scenario: Fields that are off (US-6 AC2)
- **WHEN** a field is off for the space
- **THEN** it isn't shown, and a value sent for it anyway isn't stored

#### Scenario: Required field missing (US-6 AC2)
- **WHEN** a required field is empty
- **THEN** nothing is stored and the customer sees which field to fill in

#### Scenario: Unsafe link (US-6 AC2)
- **WHEN** the social link isn't an http or https address
- **THEN** it is refused

### Requirement: Rating
The system SHALL require a rating from 1 to 5 when the space collects ratings, and SHALL store none otherwise.

#### Scenario: Ratings on and off (US-6 AC3)
- **WHEN** a space collects ratings
- **THEN** stars are shown and one must be chosen; when it doesn't, no stars are shown

### Requirement: Consent
The system SHALL store whether the customer allows sharing on social media, and SHALL treat an unticked box as no.

#### Scenario: Giving or withholding consent (US-6 AC4)
- **WHEN** a customer submits with or without ticking the box
- **THEN** the testimonial is accepted and their choice is stored

### Requirement: Photo upload
The system SHALL accept a profile photo as JPG, PNG or WebP up to 2 MB, judged by the file's contents.

#### Scenario: Wrong file (US-6 AC2)
- **WHEN** a customer uploads a larger file or another type, even one named .jpg
- **THEN** it is refused with the reason

### Requirement: Thank-you
The system SHALL thank the customer with a funny message and an animation.

#### Scenario: After submitting (US-6 AC5)
- **WHEN** the testimonial is stored
- **THEN** a funny message and an animated picture replace the form

### Requirement: Testimonial limit
The system SHALL stop accepting testimonials when a space reaches its owner's plan limit: 100 on Free, 1,000 on Pro.

#### Scenario: Space is full (US-6 AC6)
- **WHEN** a customer opens the page of a full space
- **THEN** they see a friendly message instead of the form, and a direct submission is refused

#### Scenario: Last place taken twice (US-6 AC6)
- **WHEN** several customers submit at once and one place is left
- **THEN** exactly one is accepted

### Requirement: Submission rate limit
The system SHALL limit how many testimonials one IP address can send per minute.

#### Scenario: Too many submissions (US-6 AC2)
- **WHEN** one address sends more than 5 in a minute
- **THEN** the extra ones are refused and the page asks to wait a moment
