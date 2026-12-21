using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Testimonials.Api.Data;
using Testimonials.Api.Infrastructure;
using Testimonials.Api.Submissions;

namespace Testimonials.Api.Inbox;

public enum InboxFilter { All, Favorites, WallOfLove, Hidden }

public record InboxPage(IEnumerable<TestimonialDto> Items, int Total);

public record TestimonialDto(
    int Id, string Text, byte? Rating, string CustomerName, string CustomerEmail, string? JobTitle, string? Company,
    string? SocialUrl, string? PhotoUrl, bool ConsentToShare, bool IsFavorite, bool IsOnWallOfLove, bool IsHidden, DateTime CreatedAt)
{
    public static TestimonialDto From(Testimonial t) => new(t.Id, t.Text, t.Rating, t.CustomerName, t.CustomerEmail, t.JobTitle,
        t.Company, t.SocialUrl, t.PhotoKey is null ? null : $"/api/public/photos/{t.PhotoKey}", t.ConsentToShare,
        t.IsFavorite, t.IsOnWallOfLove, t.IsHidden, t.CreatedAt);
}

public record FlagsInput(bool? IsFavorite, bool? IsOnWallOfLove, bool? IsHidden);

public record TestimonialInput(
    [Required, MaxLength(2000)] string Text,
    [Range(1, 5)] byte? Rating,
    [Required, MaxLength(100)] string CustomerName,
    [MaxLength(100)] string? JobTitle,
    [MaxLength(100)] string? Company,
    [MaxLength(300)] string? SocialUrl);

[ApiController]
[Route("api/spaces/{spaceId:int}/testimonials")]
public class InboxController(AppDbContext db, IPhotoStorage photos) : ControllerBase
{
    private const int PageSize = 20;

    /// <summary>Every action starts here, so nobody reaches testimonials of someone else's space.</summary>
    private IQueryable<Testimonial> OwnTestimonials(int spaceId)
    {
        var userId = this.UserId();
        return db.Testimonials.Where(t => t.SpaceId == spaceId && db.Spaces.Any(s => s.Id == spaceId && s.OwnerId == userId));
    }

    private Task<Testimonial?> FindAsync(int spaceId, int id, CancellationToken ct) =>
        OwnTestimonials(spaceId).FirstOrDefaultAsync(t => t.Id == id, ct);

    [HttpGet]
    public async Task<ActionResult<InboxPage>> List(int spaceId, InboxFilter filter, [Range(0, int.MaxValue)] int skip, CancellationToken ct)
    {
        var userId = this.UserId();
        if (!await db.Spaces.AnyAsync(s => s.Id == spaceId && s.OwnerId == userId, ct)) return NotFound();

        var testimonials = filter switch
        {
            InboxFilter.Favorites => OwnTestimonials(spaceId).Where(t => t.IsFavorite),
            InboxFilter.WallOfLove => OwnTestimonials(spaceId).Where(t => t.IsOnWallOfLove),
            InboxFilter.Hidden => OwnTestimonials(spaceId).Where(t => t.IsHidden),
            _ => OwnTestimonials(spaceId),
        };
        var items = await testimonials.AsNoTracking()
            .OrderByDescending(t => t.IsFavorite).ThenByDescending(t => t.CreatedAt).ThenByDescending(t => t.Id)
            .Skip(skip).Take(PageSize).ToListAsync(ct);
        return new InboxPage(items.Select(TestimonialDto.From), await testimonials.CountAsync(ct));
    }

    /// <summary>Changes only the flags that are sent.</summary>
    [HttpPatch("{id:int}")]
    public async Task<ActionResult<TestimonialDto>> SetFlags(int spaceId, int id, FlagsInput flags, CancellationToken ct)
    {
        if (await FindAsync(spaceId, id, ct) is not { } testimonial) return NotFound();
        testimonial.IsFavorite = flags.IsFavorite ?? testimonial.IsFavorite;
        testimonial.IsOnWallOfLove = flags.IsOnWallOfLove ?? testimonial.IsOnWallOfLove;
        testimonial.IsHidden = flags.IsHidden ?? testimonial.IsHidden;
        await db.SaveChangesAsync(ct);
        return TestimonialDto.From(testimonial);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<TestimonialDto>> Edit(int spaceId, int id, TestimonialInput input, CancellationToken ct)
    {
        if (await FindAsync(spaceId, id, ct) is not { } testimonial) return NotFound();

        // A rating is the customer's: it can be corrected, but not invented or taken away.
        if (testimonial.Rating is null && input.Rating is not null) return this.Invalid("rating", "This customer didn't give a rating.");
        if (testimonial.Rating is not null && input.Rating is null) return this.Invalid("rating", "Choose 1 to 5 stars.");
        var socialUrl = NullIfBlank(input.SocialUrl);
        if (socialUrl is not null && !WebAddress.IsValid(socialUrl)) return this.Invalid("socialUrl", WebAddress.Message);

        testimonial.Text = input.Text.Trim();
        testimonial.Rating = input.Rating;
        testimonial.CustomerName = input.CustomerName.Trim();
        testimonial.JobTitle = NullIfBlank(input.JobTitle);
        testimonial.Company = NullIfBlank(input.Company);
        testimonial.SocialUrl = socialUrl;
        await db.SaveChangesAsync(ct);
        return TestimonialDto.From(testimonial);
    }

    [HttpDelete("{id:int}/photo")]
    public async Task<IActionResult> RemovePhoto(int spaceId, int id, CancellationToken ct)
    {
        if (await FindAsync(spaceId, id, ct) is not { } testimonial) return NotFound();
        var key = testimonial.PhotoKey;
        testimonial.PhotoKey = null;
        await db.SaveChangesAsync(ct);
        photos.Delete(key);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int spaceId, int id, CancellationToken ct)
    {
        if (await FindAsync(spaceId, id, ct) is not { } testimonial) return NotFound();
        db.Testimonials.Remove(testimonial);
        await db.SaveChangesAsync(ct);
        photos.Delete(testimonial.PhotoKey);
        return NoContent();
    }

    private static string? NullIfBlank(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
