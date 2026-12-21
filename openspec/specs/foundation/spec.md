# foundation Specification

## Purpose

Behaviour shared by every product area: how the API reports its health and errors, and how people move around the
app on any screen size, including when the API is unavailable.

## Requirements

### Requirement: API health check
The API SHALL expose `GET /api/health` without authentication so that people and tools can tell it is running.

#### Scenario: F-1 API is running (NFR-5)
- **WHEN** an anonymous client requests `GET /api/health`
- **THEN** the response is 200 with the JSON body `{ "status": "ok" }`

### Requirement: Standard API error format
The API SHALL return errors for unknown routes and unexpected failures as `application/problem+json` with a `title`
and a `status`.

#### Scenario: F-2 Unknown API route (NFR-4)
- **WHEN** a client that accepts JSON requests an `/api` route that does not exist
- **THEN** the response is 404 as `application/problem+json` with `status` 404

#### Scenario: F-3 Unexpected failure hides internals (NFR-1)
- **WHEN** an endpoint fails with an unhandled exception outside development
- **THEN** the response is 500 as `application/problem+json` with `status` 500
- **AND** it contains no exception message, exception type or stack trace

### Requirement: App navigation
The app SHALL show a shared layout with links to Dashboard, Spaces and Billing on each of those pages, and SHALL mark
the link of the current page.

#### Scenario: F-4 Opening the app (NFR-2)
- **WHEN** a person opens `/`
- **THEN** they land on `/dashboard` and see the shared layout with Dashboard marked as current

#### Scenario: F-5 Moving between pages (NFR-2)
- **WHEN** a person selects Spaces or Billing in the navigation
- **THEN** the address, page heading and current-page mark change without a full page reload

#### Scenario: F-6 Opening a page directly (NFR-5)
- **WHEN** a person opens or refreshes `/billing` directly
- **THEN** the Billing page is shown

### Requirement: Unknown page
The app SHALL show a not-found page for addresses it does not recognise.

#### Scenario: F-7 Address does not exist (NFR-2)
- **WHEN** a person opens an address the app does not recognise
- **THEN** they see a not-found message with a link back to the dashboard

### Requirement: Small-screen layout
The shared layout SHALL be usable on screens from 375 px wide, by touch and by keyboard.

#### Scenario: F-8 Using the app on a phone (NFR-2)
- **WHEN** a person opens the app on a 375 px wide screen
- **THEN** the page does not scroll sideways
- **AND** the navigation can be opened, used to change page, and closes after a page is chosen

### Requirement: API unavailable notice
The app SHALL tell people when it cannot reach the API, and SHALL keep its navigation usable meanwhile.

#### Scenario: F-9 API is down (NFR-5)
- **WHEN** a person opens the app while the API is not running
- **THEN** a notice says the server can't be reached and offers a retry
- **AND** the navigation still works

#### Scenario: F-10 API comes back (NFR-5)
- **WHEN** the API is running again and the person selects retry
- **THEN** the notice disappears without reloading the page
