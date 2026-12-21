# Connecting Stripe (test mode)

The app runs without Stripe; only paying is unavailable, and Billing says so. These steps turn it on with test money.
Commands are PowerShell, run from the repo root.

> **Status:** U7 was built and tested against a fake Stripe, because this project has no Stripe keys. Nobody has run these
> steps against real Stripe yet. Do that once before release.

## 1. Create the Pro price
1. Sign in at <https://dashboard.stripe.com> and switch to **test mode** (or a **sandbox**).
2. **Product catalog → Create product.** Name it `Pro`, choose **Recurring**, **9.99 USD**, **Monthly**, and save.
   Keep the amount equal to `Plan.Pro` in `src/Testimonials.Api/Plans/PlanLimits.cs`, which is what the app shows.
3. Open the price and copy its id. It starts with `price_`. (The product id, `prod_`, doesn't work.)

## 2. Turn on the customer portal
In test mode, open **Settings → Billing → Customer portal**. Allow customers to **update payment methods** and to **cancel
subscriptions at the end of the billing period**, then save. Until it's saved once, **Manage subscription** fails.

Recommended: in the Checkout settings, turn on **limit customers to one subscription**. The app already refuses a second
checkout for someone on Pro; this also covers two Checkout tabs open at the same time.

## 3. Forward webhooks to your computer
Install the [Stripe CLI](https://docs.stripe.com/stripe-cli), then:
```powershell
stripe login
stripe listen --events checkout.session.completed,customer.subscription.created,customer.subscription.updated,customer.subscription.deleted --forward-to localhost:5004/api/stripe/webhook
```
It prints a signing secret that starts with `whsec_`. Leave it running: without it, payments succeed but nobody becomes Pro.

## 4. Store the settings
Copy the secret key (`sk_test_…`) from **Developers → API keys**. In a second terminal:
```powershell
dotnet user-secrets set "Stripe:SecretKey" "sk_test_..." --project src/Testimonials.Api
dotnet user-secrets set "Stripe:WebhookSecret" "whsec_..." --project src/Testimonials.Api
dotnet user-secrets set "Stripe:PriceId" "price_..." --project src/Testimonials.Api
```
User secrets live outside the repo and are only read in development. Never put these values in `appsettings*.json` or git.
Elsewhere, use the environment variables `Stripe__SecretKey`, `Stripe__WebhookSecret` and `Stripe__PriceId`.

## 5. Try it
```powershell
dotnet run --project src/Testimonials.Api --launch-profile http
npm --prefix client run dev      # in another terminal
```
1. Open <http://localhost:5173/billing> and choose **Upgrade to Pro**.
2. Pay with card `4242 4242 4242 4242`, any future date, any CVC and any name.
3. The success page changes to "You're on Pro" within seconds, and `stripe listen` shows answers with status 200.
4. **Manage subscription → Cancel** in the portal. Back in the app, Billing shows "Pro until …".
5. In the Stripe dashboard, cancel the subscription **immediately**. Reload Billing: you're on Free.

## Going live
Create the product, price and portal settings again in live mode. Under **Developers → Webhooks**, add an endpoint for
`https://<your-domain>/api/stripe/webhook` with the four events from step 3, and use its own signing secret. Set
`App__BaseUrl` to your domain, because Stripe sends people back there.

## When something is wrong
| What you see | Why |
|---|---|
| "Payments aren't set up yet" | One of the three settings is missing. Restart the API after setting them |
| Paid, but still on Free | `stripe listen` isn't running, or its secret has changed. Resend the event: `stripe events resend evt_...` |
| `stripe listen` shows 400 | `Stripe:WebhookSecret` isn't the secret that `stripe listen` printed |
| `stripe listen` shows 500 | Processing failed. See the `Error` column in the `StripeEvents` table; Stripe tries again |
| "We couldn't reach our payment provider" | The API log has Stripe's message, for example a wrong price id |
| "No such customer" in the API log | The key now belongs to another Stripe account. In your development database, run `UPDATE AspNetUsers SET StripeCustomerId = NULL` |
