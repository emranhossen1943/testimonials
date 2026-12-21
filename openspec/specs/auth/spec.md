# auth Specification

## Purpose

Lets people create an account, prove who they are in several ways, recover access, and protects sensitive actions from
someone who only has an open session.

## Requirements

### Requirement: Registration with a verified email
The system SHALL let anyone register with an email and password, and SHALL refuse sign-in until the email is confirmed.

#### Scenario: Registering (US-1 AC1)
- **WHEN** a visitor registers with a valid email and password
- **THEN** an unconfirmed account exists and a confirmation link is sent to that email

#### Scenario: Signing in before confirming (US-1 AC2)
- **WHEN** the person signs in with the right password before confirming
- **THEN** they are told to confirm their email and can have the link sent again

#### Scenario: Confirming (US-1 AC3)
- **WHEN** the person opens the confirmation link and enters the password they registered with
- **THEN** the email is confirmed and they land on the dashboard, signed in

#### Scenario: Someone else registered the address first (US-1 AC3)
- **WHEN** the owner of an address opens a confirmation link for an account that has another person's password
- **THEN** nothing is confirmed, and a reset link lets the owner choose the password and finish the registration

### Requirement: No account discovery
The system SHALL NOT reveal to anonymous people whether an email has an account.

#### Scenario: Known and unknown emails look the same (US-1 AC1, US-3 AC1)
- **WHEN** someone registers, asks for a reset link or signs in with a wrong password
- **THEN** the response is the same whether or not the email has an account

### Requirement: Two-factor authentication
The system SHALL let a signed-in person require a code from an authenticator app at sign-in, with single-use recovery
codes as a fallback.

#### Scenario: Turning it on (US-2 AC1)
- **WHEN** a person scans the QR code and enters a valid code
- **THEN** two-factor is on and recovery codes are shown once

#### Scenario: Signing in with it (US-2 AC1)
- **WHEN** that person signs in with their password
- **THEN** they are asked for a code and get in only with a valid code or an unused recovery code

### Requirement: Passkeys
The system SHALL let a signed-in person add and remove passkeys, and sign in with a passkey instead of a password.

#### Scenario: Adding and using a passkey (US-2 AC2)
- **WHEN** a person adds a passkey, signs out and chooses to sign in with a passkey
- **THEN** they are signed in without entering a password

### Requirement: Password confirmation
The system SHALL require the password again before sensitive actions unless it was confirmed in the last 15 minutes.
Sensitive actions are turning off two-factor, new recovery codes, adding or removing a passkey, and changing the email
or password.

#### Scenario: Not confirmed recently (US-2 AC3)
- **WHEN** a signed-in person starts a sensitive action without a recent confirmation
- **THEN** the action is refused until they enter their password

#### Scenario: Confirmed recently (US-2 AC3)
- **WHEN** they do another sensitive action within 15 minutes
- **THEN** it goes ahead without asking again

### Requirement: Password reset
The system SHALL let a person set a new password through a link sent to their email.

#### Scenario: Resetting (US-3 AC1)
- **WHEN** a person asks for a reset link, opens it and chooses a new password
- **THEN** the new password works and the old one doesn't

### Requirement: Protected owner area
The system SHALL refuse anonymous access to owner pages and owner API endpoints.

#### Scenario: Anonymous access (US-1 AC2)
- **WHEN** an anonymous person opens an owner page or calls an owner endpoint
- **THEN** the page leads to sign-in and the endpoint returns 401
