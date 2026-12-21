using Microsoft.EntityFrameworkCore;
using Testimonials.Api.Data;

namespace Testimonials.Api.Embed;

/// <summary>What visitors of other websites may see of a testimonial. Never the email.</summary>
public record EmbedTestimonialDto(
    string Text, byte? Rating, string CustomerName, string? JobTitle, string? Company, string? SocialUrl, string? PhotoUrl);

public static class WallOfLove
{
    /// <summary>The testimonials every embed of a space shows, in order. The preview uses it too.</summary>
    public static Task<List<EmbedTestimonialDto>> WallOfLoveAsync(this AppDbContext db, int spaceId, bool showRating, CancellationToken ct) =>
        db.Testimonials
            .Where(t => t.SpaceId == spaceId && t.IsOnWallOfLove && !t.IsHidden)
            .OrderByDescending(t => t.IsFavorite).ThenByDescending(t => t.CreatedAt)
            .Select(t => new EmbedTestimonialDto(t.Text, showRating ? t.Rating : null, t.CustomerName, t.JobTitle, t.Company,
                t.SocialUrl, t.PhotoKey == null ? null : "/api/public/photos/" + t.PhotoKey))
            .ToListAsync(ct);
}
