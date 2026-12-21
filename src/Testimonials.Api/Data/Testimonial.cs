using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Testimonials.Api.Data;

public class Testimonial : ITimestamped
{
    public int Id { get; set; }
    public int SpaceId { get; set; }
    public required string Text { get; set; }
    /// <summary>1 to 5, or null if the space didn't collect ratings at the time.</summary>
    public byte? Rating { get; set; }
    public required string CustomerName { get; set; }
    public required string CustomerEmail { get; set; }
    public string? JobTitle { get; set; }
    public string? Company { get; set; }
    public string? SocialUrl { get; set; }
    public string? PhotoKey { get; set; }
    public bool ConsentToShare { get; set; }
    /// <summary>Only affects order.</summary>
    public bool IsFavorite { get; set; }
    /// <summary>Shown in embeds, unless hidden.</summary>
    public bool IsOnWallOfLove { get; set; }
    /// <summary>Always wins over the wall of love.</summary>
    public bool IsHidden { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class TestimonialConfiguration : IEntityTypeConfiguration<Testimonial>
{
    public void Configure(EntityTypeBuilder<Testimonial> testimonial)
    {
        testimonial.ToTable(t => t.HasCheckConstraint("CK_Testimonials_Rating", "[Rating] BETWEEN 1 AND 5"));
        testimonial.Property(t => t.Text).HasMaxLength(2000);
        testimonial.Property(t => t.CustomerName).HasMaxLength(100);
        testimonial.Property(t => t.CustomerEmail).HasMaxLength(256);
        testimonial.Property(t => t.JobTitle).HasMaxLength(100);
        testimonial.Property(t => t.Company).HasMaxLength(100);
        testimonial.Property(t => t.SocialUrl).HasMaxLength(300);
        testimonial.Property(t => t.PhotoKey).HasMaxLength(64).IsUnicode(false);
        testimonial.HasIndex(t => new { t.SpaceId, t.CreatedAt });
        testimonial.HasIndex(t => new { t.SpaceId, t.IsOnWallOfLove, t.IsHidden });
        testimonial.HasOne<Space>().WithMany().HasForeignKey(t => t.SpaceId).OnDelete(DeleteBehavior.Cascade);
    }
}
