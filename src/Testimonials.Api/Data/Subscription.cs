namespace Testimonials.Api.Data;

/// <summary>A copy of the user's Stripe subscription. Stripe is the source of truth.</summary>
public class Subscription : ITimestamped
{
    public int Id { get; set; }
    public required string UserId { get; set; }
    public required string StripeSubscriptionId { get; set; }
    public required string Status { get; set; }
    public DateTime CurrentPeriodEnd { get; set; }
    public bool CancelAtPeriodEnd { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
