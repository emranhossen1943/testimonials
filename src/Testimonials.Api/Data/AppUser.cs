using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Testimonials.Api.Data;

public class AppUser : IdentityUser
{
    /// <summary>Set at the first checkout and reused for later ones.</summary>
    public string? StripeCustomerId { get; set; }
}

public class AppUserConfiguration : IEntityTypeConfiguration<AppUser>
{
    public void Configure(EntityTypeBuilder<AppUser> user)
    {
        user.Property(u => u.StripeCustomerId).HasMaxLength(255).IsUnicode(false);
        user.HasIndex(u => u.StripeCustomerId).IsUnique(); // SQL Server: only when set.
    }
}
