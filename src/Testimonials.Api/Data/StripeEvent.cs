using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Testimonials.Api.Data;

/// <summary>A log of webhook deliveries. The payload isn't kept; Stripe's dashboard has it.</summary>
public class StripeEvent
{
    public const int MaxErrorLength = 2000;

    [Key] public required string EventId { get; set; }
    public required string Type { get; set; }
    public DateTime StripeCreatedAt { get; set; }
    public DateTime ReceivedAt { get; set; }
    /// <summary>Set on success. An event with this set is never processed again.</summary>
    public DateTime? ProcessedAt { get; set; }
    public string? Error { get; set; }
}

public class StripeEventConfiguration : IEntityTypeConfiguration<StripeEvent>
{
    public void Configure(EntityTypeBuilder<StripeEvent> stripeEvent)
    {
        stripeEvent.Property(e => e.EventId).HasMaxLength(255).IsUnicode(false);
        stripeEvent.Property(e => e.Type).HasMaxLength(100).IsUnicode(false);
        stripeEvent.Property(e => e.Error).HasMaxLength(StripeEvent.MaxErrorLength);
    }
}
