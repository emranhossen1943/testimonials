using Microsoft.EntityFrameworkCore;
using Testimonials.Api.Data;

namespace Testimonials.Api.Plans;

/// <param name="MonthlyPrice">In US dollars, for display. Stripe charges the price set up there, so keep them equal.</param>
public record Plan(string Name, decimal MonthlyPrice, int SpaceLimit, int TestimonialLimit)
{
    public static readonly Plan Free = new("Free", 0, 3, 100);
    public static readonly Plan Pro = new("Pro", 9.99m, 25, 1000);
}

/// <summary>The only place that decides which plan someone is on and what it allows.</summary>
public class PlanLimits(AppDbContext db)
{
    // past_due keeps access while Stripe retries the payment.
    private static readonly string[] ProStatuses = ["active", "trialing", "past_due"];

    public static bool GivesPro(string subscriptionStatus) => ProStatuses.Contains(subscriptionStatus);

    public async Task<Plan> GetPlanAsync(string userId, CancellationToken ct = default) =>
        await db.Subscriptions.AnyAsync(s => s.UserId == userId && ProStatuses.Contains(s.Status), ct) ? Plan.Pro : Plan.Free;

    /// <summary>
    /// Whether the owner can add a space. Call it inside a transaction: it makes other requests from
    /// this owner wait, so parallel requests can't pass the limit together.
    /// </summary>
    public async Task<bool> CanAddSpaceAsync(string userId, CancellationToken ct = default)
    {
        await db.LockAsync($"spaces:{userId}", ct);
        var plan = await GetPlanAsync(userId, ct);
        return await db.Spaces.CountAsync(s => s.OwnerId == userId, ct) < plan.SpaceLimit;
    }

    /// <summary>Whether the space has room. Call it inside a transaction, like <see cref="CanAddSpaceAsync"/>.</summary>
    public async Task<bool> CanAddTestimonialAsync(Space space, CancellationToken ct = default)
    {
        await db.LockAsync(TestimonialLock(space.Id), ct);
        return await db.Spaces.AnyAsync(s => s.Id == space.Id, ct) // It may have been deleted while we waited.
            && await HasRoomForTestimonialAsync(space, ct);
    }

    public static string TestimonialLock(int spaceId) => $"testimonials:{spaceId}";

    /// <summary>For showing whether a space accepts testimonials. Doesn't reserve a place.</summary>
    public async Task<bool> HasRoomForTestimonialAsync(Space space, CancellationToken ct = default)
    {
        var plan = await GetPlanAsync(space.OwnerId, ct);
        return await db.Testimonials.CountAsync(t => t.SpaceId == space.Id, ct) < plan.TestimonialLimit;
    }
}
