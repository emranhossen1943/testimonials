# User Stories — Testimonials (Inception)

Status: **Approved 2026-12-01**. Each story maps to requirements in `requirements.md` and to a unit
in `units-of-work.md`. Acceptance criteria (AC) are what Construction verification checks.

## Auth (U1)
**US-1 Sign up** — As a visitor, I want to create an account so I can collect testimonials. *(FR-1.1, FR-1.2)*
- AC1 Registering with a valid email/password creates an unconfirmed account and sends a confirmation email.
- AC2 Logging in before confirming shows "confirm your email" with a resend link.
- AC3 Opening the link and entering my password confirms the email, and I land on the dashboard.

**US-2 Secure my account** — As a user, I want 2FA and passkeys. *(FR-1.3, FR-1.4, FR-1.5)*
- AC1 Enabling 2FA shows a QR code and recovery codes; next login asks for a code.
- AC2 I can add a passkey and later sign in with it without a password.
- AC3 Disabling 2FA or removing a passkey asks for my password if I haven't confirmed it in the last 15 min.

**US-3 Recover access** — As a user, I want to reset a forgotten password. *(FR-1.6)*
- AC1 Forgot-password sends a reset link; the link lets me set a new password.

## Spaces (U2)
**US-4 Create a space** — As a user, I want to set up a collection page. *(FR-2.1–2.5, FR-2.7)*
- AC1 I enter title, subtitle, ask; Name and Email fields are shown as locked + required.
- AC2 I can turn on Job title, Company, Social link, Photo, and mark each required or optional.
- AC3 I can toggle rating collection and pick one of 4 themes, seeing a preview.
- AC4 After saving, a success page shows the public link with a working copy button.

**US-5 Manage spaces** — As a user, I want to edit or delete my spaces. *(FR-2.6, FR-7.6)*
- AC1 Edits are reflected on the public page immediately.
- AC2 Delete requires password confirmation and removes the space and its testimonials.
- AC3 On Free, creating a 4th space is refused with an upgrade prompt.

## Public submission (U3)
**US-6 Leave a testimonial** — As a customer, I want to submit a testimonial without an account. *(FR-3)*
- AC1 The page shows the space's title, subtitle, ask and theme.
- AC2 Only enabled fields appear; required ones block submission when empty.
- AC3 Rating stars appear only when the space collects ratings.
- AC4 I can give or withhold social-sharing consent.
- AC5 After submitting I see a funny message and animation.
- AC6 If the space is at its limit, I see a friendly "not accepting testimonials" message instead of the form.

## Inbox (U4)
**US-7 Review testimonials** — As a user, I want to see everything customers submitted. *(FR-4.1, FR-4.3)*
- AC1 Each card shows submitter details, text, rating, consent and date.
- AC2 Favorites appear first; filters narrow the list.

**US-8 Curate testimonials** — As a user, I want to act on each testimonial. *(FR-4.2, FR-4.4)*
- AC1 Star toggles favorite; heart toggles wall of love; both persist after reload.
- AC2 The ⋯ menu lets me edit, hide/unhide, or delete (with confirm).
- AC3 Hidden testimonials never appear in embeds.

## Embed (U5)
**US-9 Embed on my site** — As a user, I want to show testimonials on my website. *(FR-5)*
- AC1 Changing layout, dark mode, animation, background or rating toggle updates the live preview instantly.
- AC2 I can copy a script snippet and an iframe snippet.
- AC3 Pasting the script into a plain HTML page on another origin renders my wall-of-love testimonials,
  sized to fit without scrollbars.
- AC4 Changing widget settings later updates the embed without changing the snippet.

## Dashboard (U6)
**US-10 See how collection is going** — As a user, I want stats at a glance. *(FR-6)*
- AC1 Counters show totals, unique customers, average rating, wall-of-love count, spaces.
- AC2 The chart shows testimonials over time; density and range filters change it.
- AC3 Usage against plan limits is visible.
- AC4 Free users see an upgrade banner; Pro users don't.

## Billing (U7)
**US-11 Upgrade to Pro** — As a free user, I want more spaces and testimonials. *(FR-7.1–7.3, FR-7.6)*
- AC1 Billing shows Free and Pro with my current plan; Upgrade opens Stripe Checkout.
- AC2 Paying with a Stripe test card returns me to a success message.
- AC3 After the webhook arrives, my plan is Pro and the new limits apply.
- AC4 Replaying the same webhook event doesn't duplicate anything.

**US-12 Manage my subscription** — As a Pro user, I want to see and manage my plan. *(FR-7.4, FR-7.5)*
- AC1 Billing shows I'm subscribed, with the renewal date and a Manage button (Stripe portal).
- AC2 When the subscription ends, I'm on Free again and over-limit creation is blocked; data stays.
