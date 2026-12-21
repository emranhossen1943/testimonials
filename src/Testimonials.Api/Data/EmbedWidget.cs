using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Testimonials.Api.Data;

public enum WidgetLayout { Masonry, Carousel }

public enum WidgetAnimation { None, Fade, Slide }

/// <summary>Shows a space's wall of love on other websites.</summary>
public class EmbedWidget : ITimestamped
{
    /// <summary>Public, so it must be random. EF would generate sequential values.</summary>
    public Guid Id { get; init; } = Guid.NewGuid();
    public int SpaceId { get; set; }
    /// <summary>The owner's label, never shown publicly.</summary>
    public required string Name { get; set; }
    public WidgetLayout Layout { get; set; }
    public bool DarkMode { get; set; }
    public WidgetAnimation Animation { get; set; }
    /// <summary>As #RRGGBB.</summary>
    public required string BackgroundColor { get; set; }
    public bool ShowRating { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class EmbedWidgetConfiguration : IEntityTypeConfiguration<EmbedWidget>
{
    public void Configure(EntityTypeBuilder<EmbedWidget> widget)
    {
        widget.Property(w => w.Id).ValueGeneratedNever();
        widget.Property(w => w.Name).HasMaxLength(60);
        widget.Property(w => w.BackgroundColor).HasMaxLength(7).IsFixedLength().IsUnicode(false);
        widget.HasIndex(w => w.SpaceId);
        widget.HasOne<Space>().WithMany().HasForeignKey(w => w.SpaceId).OnDelete(DeleteBehavior.Cascade);
    }
}
