# billing Specification

## Purpose

Lets owners upgrade to Pro, manage or cancel it themselves, and always have the plan that Stripe says they paid for.

## Requirements

### Requirement: Plan overview
The system SHALL show both plans with their price and limits, and SHALL mark the one the owner is on.

#### Scenario: Looking at the plans (US-11 AC1)
- **WHEN** an owner on Free opens Billing
- **THEN** they see Free ($0, 3 spaces, 100 testimonials per space) marked as their plan, and Pro ($9.99 a month,
  25 spaces, 1,000 per space) with an Upgrade button

#### Scenario: Not signed in (US-11 AC1)
- **WHEN** someone who isn't signed in asks for billing details, a checkout or the portal
- **THEN** they are refused

### Requirement: Upgrade through Stripe Checkout
The system SHALL send a Free owner to Stripe Checkout for a monthly Pro subscription, and SHALL use one Stripe customer
per owner.

#### Scenario: Starting an upgrade (US-11 AC1)
- **WHEN** an owner on Free chooses Upgrade
- **THEN** Stripe Checkout opens for the Pro price

#### Scenario: Clicking twice, or coming back later (US-11 AC1)
- **WHEN** an owner starts a checkout more than once, even at the same moment
- **THEN** every checkout belongs to the same Stripe customer

#### Scenario: Already subscribed (US-11 AC1)
- **WHEN** an owner who has a Pro subscription starts a checkout
- **THEN** it is refused, so they can't pay twice

#### Scenario: Paying (US-11 AC2)
- **WHEN** the payment succeeds
- **THEN** the owner returns to a page that confirms it, and that says so honestly if the plan change takes longer

### Requirement: Plan changes only through webhooks
The system SHALL change a plan only after a Stripe webhook with a valid signature, using what Stripe says about the
subscription at that moment.

#### Scenario: The webhook arrives (US-11 AC3)
- **WHEN** Stripe reports the new subscription
- **THEN** the owner is on Pro and can create a fourth space

#### Scenario: Opening the success page without paying (US-11 AC3)
- **WHEN** someone opens the success address themselves
- **THEN** their plan doesn't change

#### Scenario: Wrong signature (US-11 AC3)
- **WHEN** a request to the webhook address has no valid signature
- **THEN** it is refused and nothing is stored

#### Scenario: Events in the wrong order (US-11 AC3)
- **WHEN** an older event arrives after a newer one
- **THEN** the plan still matches Stripe

#### Scenario: Late event for an earlier subscription (US-11 AC3)
- **WHEN** an owner has subscribed again and an event for their old, canceled subscription arrives
- **THEN** they stay on Pro

### Requirement: Each event counts once
The system SHALL log every Stripe event and process it at most once, and SHALL let Stripe retry one that failed.

#### Scenario: The same event again (US-11 AC4)
- **WHEN** Stripe delivers an event that was already processed, or delivers it several times at once
- **THEN** it answers with success and nothing is stored twice

#### Scenario: Processing fails (US-11 AC4)
- **WHEN** an event can't be processed
- **THEN** the error is logged, Stripe is asked to retry, and the retry works once the cause is gone

### Requirement: Managing the subscription
The system SHALL show Pro owners their subscription and let them manage it in Stripe's customer portal.

#### Scenario: Renewing subscription (US-12 AC1)
- **WHEN** a Pro owner opens Billing
- **THEN** they see that they're on Pro, the renewal date and a Manage subscription button that opens the portal

#### Scenario: Canceled but still running (US-12 AC1)
- **WHEN** the owner has canceled and the paid period isn't over
- **THEN** they see until which date they have Pro, and keep its limits

#### Scenario: Failed payment (US-12 AC1)
- **WHEN** Stripe couldn't charge the card and is still retrying
- **THEN** the owner keeps Pro and is told to update their card

### Requirement: End of a subscription
The system SHALL return the owner to Free when the subscription ends, and SHALL keep everything they have.

#### Scenario: The subscription ends (US-12 AC2)
- **WHEN** a Pro owner with more than the Free limits loses the subscription
- **THEN** they're on Free, all spaces and testimonials are still there, and new ones over the limit are refused

### Requirement: Running without Stripe
The system SHALL run without Stripe settings, with only paying unavailable.

#### Scenario: Keys aren't set (US-11 AC1)
- **WHEN** the Stripe settings are missing and an owner opens Billing
- **THEN** the page says payments aren't set up, and a checkout or portal request is refused with that reason
