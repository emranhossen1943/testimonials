# dashboard Specification

## Purpose

Shows owners how collecting is going, across their spaces and over time, and how much of their plan they use.

## Requirements

### Requirement: Counters
The system SHALL show the number of testimonials, unique customers, wall-of-love testimonials and spaces, and the average
rating, for all of the owner's spaces or a chosen one.

#### Scenario: All spaces (US-10 AC1)
- **WHEN** an owner opens the dashboard
- **THEN** the counters cover all their spaces and nobody else's, and one person writing twice counts once

#### Scenario: No ratings (US-10 AC1)
- **WHEN** none of the testimonials has a rating
- **THEN** the average shows a dash, and testimonials without a rating never lower an average

### Requirement: Chart over time
The system SHALL show how many testimonials arrived per day, week or month over 7, 30 or 90 days or all time.

#### Scenario: Changing the filters (US-10 AC2)
- **WHEN** the owner changes the density or the range
- **THEN** the chart changes, and periods without testimonials show as zero

#### Scenario: Time zones (US-10 AC2)
- **WHEN** a testimonial arrives at 01:30 local time
- **THEN** it counts for that local day, whatever day it is in UTC

### Requirement: Plan usage
The system SHALL show spaces used and testimonials per space against the plan's limits.

#### Scenario: Usage (US-10 AC3)
- **WHEN** an owner on Free has 2 spaces
- **THEN** the dashboard shows 2 of 3 spaces, and each space's testimonials of 100

### Requirement: Upgrade banner
The system SHALL show a banner that leads to billing to owners on Free only.

#### Scenario: Free and Pro (US-10 AC4)
- **WHEN** an owner on Free opens the dashboard
- **THEN** the banner is shown, and an owner on Pro doesn't see it
