using Microsoft.EntityFrameworkCore;
using Stripe;
using Testimonials.Api.Data;

namespace Testimonials.Api.Billing;

/// <summary>Keeps our copy of a subscription equal to Stripe's. Nothing else changes a plan.</summary>
public class StripeEventProcessor(AppDbContext db, StripeBilling billing, TimeProvider time, ILogger<StripeEventProcessor> logger)
{
    /// <summary>Processes an event once, however often it is delivered. False if it failed and Stripe should retry.</summary>
    public async Task<bool> ProcessAsync(Event stripeEvent)
    {
        await LogAsync(stripeEvent);
        try
        {
            await using var transaction = await db.Database.BeginTransactionAsync();
            await db.LockAsync($"stripe-event:{stripeEvent.Id}"); // A second delivery waits here, then finds it processed.
            var entry = await db.StripeEvents.SingleAsync(e => e.EventId == stripeEvent.Id);
            if (entry.ProcessedAt is not null) return true;

            if (CustomerOf(stripeEvent) is { } customerId) await UpdateSubscriptionAsync(customerId);

            entry.ProcessedAt = time.GetUtcNow().UtcDateTime;
            entry.Error = null;
            await db.SaveChangesAsync();
            await transaction.CommitAsync();
            return true;
        }
        catch (Exception error)
        {
            logger.LogError(error, "Processing Stripe event {EventId} ({Type}) failed.", stripeEvent.Id, stripeEvent.Type);
            var details = error.ToString();
            if (details.Length > StripeEvent.MaxErrorLength) details = details[..StripeEvent.MaxErrorLength];
            await db.StripeEvents.Where(e => e.EventId == stripeEvent.Id && e.ProcessedAt == null)
                .ExecuteUpdateAsync(e => e.SetProperty(x => x.Error, details));
            return false;
        }
    }

    /// <summary>Saved before processing, so an event that fails has a row for its error.</summary>
    private async Task LogAsync(Event stripeEvent)
    {
        if (await db.StripeEvents.AnyAsync(e => e.EventId == stripeEvent.Id)) return;
        db.StripeEvents.Add(new StripeEvent
        {
            EventId = stripeEvent.Id, Type = stripeEvent.Type, StripeCreatedAt = stripeEvent.Created, ReceivedAt = time.GetUtcNow().UtcDateTime,
        });
        try { await db.SaveChangesAsync(); }
        catch (DbUpdateException e) when (AppDbContext.IsDuplicate(e)) { } // Delivered twice at the same moment.
        db.ChangeTracker.Clear();
    }

    /// <summary>The customer whose subscription may have changed, or null for events we don't need.</summary>
    private static string? CustomerOf(Event stripeEvent) => stripeEvent.Type switch
    {
        EventTypes.CheckoutSessionCompleted => ((Stripe.Checkout.Session)stripeEvent.Data.Object).CustomerId,
        EventTypes.CustomerSubscriptionCreated or EventTypes.CustomerSubscriptionUpdated or EventTypes.CustomerSubscriptionDeleted =>
            ((Stripe.Subscription)stripeEvent.Data.Object).CustomerId,
        _ => null,
    };

    /// <summary>Stores what Stripe says now, not what the event said, so the order of events doesn't matter.</summary>
    private async Task UpdateSubscriptionAsync(string customerId)
    {
        var userId = await db.Users.Where(u => u.StripeCustomerId == customerId).Select(u => u.Id).SingleOrDefaultAsync();
        if (userId is null)
        {
            logger.LogWarning("Stripe customer {CustomerId} doesn't belong to any user, so the event is ignored.", customerId);
            return;
        }

        // From asking Stripe until saving the answer, so an older answer can't overwrite a newer one.
        await db.LockAsync($"stripe-subscription:{customerId}");
        if (await billing.GetSubscriptionAsync(customerId) is not { } current) return;

        var stored = await db.Subscriptions.SingleOrDefaultAsync(s => s.UserId == userId);
        if (stored is null)
        {
            stored = new Data.Subscription { UserId = userId, StripeSubscriptionId = "", Status = "" };
            db.Subscriptions.Add(stored);
        }
        stored.StripeSubscriptionId = current.Id;
        stored.Status = current.Status;
        // Canceling in the portal sets either of these, depending on the Stripe account.
        stored.CancelAtPeriodEnd = current.CancelAtPeriodEnd || current.CancelAt is not null;
        stored.CurrentPeriodEnd = current.CancelAt ?? current.Items.Max(i => i.CurrentPeriodEnd);
    }
}
