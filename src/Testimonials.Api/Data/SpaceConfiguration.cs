using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Testimonials.Api.Data;

public class SpaceConfiguration : IEntityTypeConfiguration<Space>
{
    public void Configure(EntityTypeBuilder<Space> space)
    {
        space.Property(s => s.Slug).HasMaxLength(60).IsUnicode(false);
        space.Property(s => s.Title).HasMaxLength(100);
        space.Property(s => s.Subtitle).HasMaxLength(200);
        space.Property(s => s.Ask).HasMaxLength(500);
        space.HasIndex(s => s.Slug).IsUnique();
        space.HasIndex(s => s.OwnerId);
        space.HasOne<AppUser>().WithMany().HasForeignKey(s => s.OwnerId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class SubscriptionConfiguration : IEntityTypeConfiguration<Subscription>
{
    public void Configure(EntityTypeBuilder<Subscription> subscription)
    {
        subscription.Property(s => s.StripeSubscriptionId).HasMaxLength(255).IsUnicode(false);
        subscription.Property(s => s.Status).HasMaxLength(32).IsUnicode(false);
        subscription.HasIndex(s => s.UserId).IsUnique();
        subscription.HasIndex(s => s.StripeSubscriptionId).IsUnique();
        subscription.HasOne<AppUser>().WithOne().HasForeignKey<Subscription>(s => s.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}
