using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Stripe;
using Testimonials.Api.Data;
using Testimonials.Api.Infrastructure;
using Testimonials.Api.Plans;
using Checkout = Stripe.Checkout;
using Portal = Stripe.BillingPortal;

namespace Testimonials.Api.Billing;

/// <summary>Everything we ask Stripe. Only use it when <see cref="StripeOptions.IsConfigured"/>.</summary>
public class StripeBilling(HttpClient http, IOptions<StripeOptions> stripe, IOptions<AppOptions> app, AppDbContext db)
{
    // Created on first use, because Stripe.net refuses an empty key and the app must run without one.
    private readonly Lazy<StripeClient> _client = new(() => new StripeClient(new StripeClientOptions
    {
        ApiKey = stripe.Value.SecretKey,
        ApiBase = string.IsNullOrWhiteSpace(stripe.Value.ApiBase) ? null : stripe.Value.ApiBase,
        HttpClient = new SystemNetHttpClient(http),
    }));

    private V1Services Api => _client.Value.V1;

    /// <summary>True if this error means Stripe refused a request or couldn't be reached.</summary>
    public static bool IsStripeFailure(Exception error) => error is StripeException or HttpRequestException or OperationCanceledException;

    /// <summary>The address of a new Stripe Checkout page, or null if the user already has a Pro subscription.</summary>
    public async Task<string?> StartCheckoutAsync(string userId)
    {
        var customerId = await GetOrCreateCustomerAsync(userId);
        // Stripe knows about a payment before we do. Asking it stops someone from paying twice.
        if (await GetSubscriptionAsync(customerId) is { } current && PlanLimits.GivesPro(current.Status)) return null;

        var session = await Api.Checkout.Sessions.CreateAsync(new Checkout.SessionCreateOptions
        {
            Mode = "subscription",
            Customer = customerId,
            LineItems = [new() { Price = stripe.Value.PriceId, Quantity = 1 }],
            SuccessUrl = $"{app.Value.BaseUrl}/billing/success?session_id={{CHECKOUT_SESSION_ID}}",
            CancelUrl = $"{app.Value.BaseUrl}/billing",
        });
        return session.Url;
    }

    /// <summary>The address of a Customer Portal page, where people change their card or cancel.</summary>
    public async Task<string> OpenPortalAsync(string customerId) =>
        (await Api.BillingPortal.Sessions.CreateAsync(new Portal.SessionCreateOptions
        {
            Customer = customerId,
            ReturnUrl = $"{app.Value.BaseUrl}/billing",
        })).Url;

    /// <summary>
    /// What Stripe says now about this customer's current subscription: one that gives Pro if there is any,
    /// otherwise the newest. Someone who subscribed again also has older, canceled ones.
    /// </summary>
    public async Task<Stripe.Subscription?> GetSubscriptionAsync(string customerId)
    {
        var all = await Api.Subscriptions.ListAsync(new SubscriptionListOptions { Customer = customerId, Status = "all", Limit = 100 });
        return all.OrderByDescending(s => PlanLimits.GivesPro(s.Status)).ThenByDescending(s => s.Created).FirstOrDefault();
    }

    /// <summary>Two quick clicks wait for each other here, so they share one customer.</summary>
    private async Task<string> GetOrCreateCustomerAsync(string userId)
    {
        await using var transaction = await db.Database.BeginTransactionAsync();
        await db.LockAsync($"stripe-customer:{userId}");

        var user = await db.Users.Where(u => u.Id == userId).Select(u => new { u.Email, u.StripeCustomerId }).SingleAsync();
        if (user.StripeCustomerId is not null) return user.StripeCustomerId;

        var customer = await Api.Customers.CreateAsync(new CustomerCreateOptions { Email = user.Email, Metadata = new() { ["userId"] = userId } });
        await db.Users.Where(u => u.Id == userId).ExecuteUpdateAsync(u => u.SetProperty(x => x.StripeCustomerId, customer.Id));
        await transaction.CommitAsync();
        return customer.Id;
    }
}
