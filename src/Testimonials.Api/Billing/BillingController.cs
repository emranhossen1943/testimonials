using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Testimonials.Api.Data;
using Testimonials.Api.Infrastructure;
using Testimonials.Api.Plans;

namespace Testimonials.Api.Billing;

/// <param name="IsConfigured">False while the Stripe settings are missing, so nobody can pay.</param>
/// <param name="CurrentPeriodEnd">The renewal date, or the last day of Pro if <paramref name="CancelAtPeriodEnd"/>.</param>
public record BillingDto(
    string Plan, IReadOnlyList<Plan> Plans, bool IsConfigured, string? SubscriptionStatus, DateTime? CurrentPeriodEnd, bool CancelAtPeriodEnd);

/// <summary>A page at Stripe to send the browser to.</summary>
public record RedirectDto(string Url);

[ApiController]
[Route("api/billing")]
public class BillingController(
    AppDbContext db, PlanLimits limits, StripeBilling billing, IOptions<StripeOptions> stripe, ILogger<BillingController> logger) : ControllerBase
{
    [HttpGet]
    public async Task<BillingDto> Get(CancellationToken ct)
    {
        var userId = this.UserId();
        var plan = await limits.GetPlanAsync(userId, ct);
        var subscription = await db.Subscriptions.AsNoTracking().FirstOrDefaultAsync(s => s.UserId == userId, ct);
        return new BillingDto(plan.Name, [Plan.Free, Plan.Pro], stripe.Value.IsConfigured,
            subscription?.Status, subscription?.CurrentPeriodEnd, subscription?.CancelAtPeriodEnd ?? false);
    }

    // Neither action passes on the request's cancellation: leaving the page halfway must not lose a new customer's id.

    [HttpPost("checkout")]
    public Task<ActionResult<RedirectDto>> Checkout() => AskStripeAsync(async userId =>
    {
        var url = await limits.GetPlanAsync(userId) == Plan.Pro ? null : await billing.StartCheckoutAsync(userId);
        return url is not null
            ? new RedirectDto(url)
            : this.Fail(StatusCodes.Status409Conflict, "already_pro", "You already have a Pro subscription. If you've just paid, it can take a minute to show here.");
    });

    [HttpPost("portal")]
    public Task<ActionResult<RedirectDto>> Portal() => AskStripeAsync(async userId =>
    {
        var customerId = await db.Users.Where(u => u.Id == userId).Select(u => u.StripeCustomerId).SingleAsync();
        return customerId is not null
            ? new RedirectDto(await billing.OpenPortalAsync(customerId))
            : this.Fail(StatusCodes.Status409Conflict, "no_subscription", "You don't have a subscription to manage yet.");
    });

    private async Task<ActionResult<RedirectDto>> AskStripeAsync(Func<string, Task<ActionResult<RedirectDto>>> action)
    {
        if (!stripe.Value.IsConfigured)
            return this.Fail(StatusCodes.Status503ServiceUnavailable, "billing_not_configured", "Payments aren't set up on this server yet.");
        try
        {
            return await action(this.UserId());
        }
        catch (Exception error) when (StripeBilling.IsStripeFailure(error))
        {
            logger.LogError(error, "A request to Stripe failed.");
            return this.Fail(StatusCodes.Status502BadGateway, "stripe_unavailable", "We couldn't reach our payment provider. You haven't been charged. Please try again in a moment.");
        }
    }
}
