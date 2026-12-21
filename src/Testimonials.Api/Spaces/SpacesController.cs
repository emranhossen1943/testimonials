using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Testimonials.Api.Auth;
using Testimonials.Api.Data;
using Testimonials.Api.Infrastructure;
using Testimonials.Api.Plans;
using Testimonials.Api.Submissions;

namespace Testimonials.Api.Spaces;

public record SpaceInput(
    [Required, MaxLength(100)] string Title,
    [MaxLength(200)] string? Subtitle,
    [Required, MaxLength(500)] string Ask,
    Theme Theme,
    bool CollectRating,
    FieldSetting JobTitleField,
    FieldSetting CompanyField,
    FieldSetting SocialLinkField,
    FieldSetting PhotoField,
    [MinLength(3), RegularExpression(Slug.Pattern, ErrorMessage = "Use 3 to 60 lowercase letters, numbers and dashes, and don't start or end with a dash.")]
    string? Slug);

public record SpaceDto(
    int Id, string Slug, string Title, string? Subtitle, string Ask, Theme Theme, bool CollectRating,
    FieldSetting JobTitleField, FieldSetting CompanyField, FieldSetting SocialLinkField, FieldSetting PhotoField, DateTime CreatedAt)
{
    public static SpaceDto From(Space s) => new(s.Id, s.Slug, s.Title, s.Subtitle, s.Ask, s.Theme, s.CollectRating,
        s.JobTitleField, s.CompanyField, s.SocialLinkField, s.PhotoField, s.CreatedAt);
}

[ApiController]
[Route("api/spaces")]
public class SpacesController(AppDbContext db, PlanLimits limits, IPhotoStorage photos) : ControllerBase
{
    private IQueryable<Space> OwnSpaces
    {
        get
        {
            var userId = this.UserId();
            return db.Spaces.Where(s => s.OwnerId == userId);
        }
    }

    [HttpGet]
    public async Task<IEnumerable<SpaceDto>> List(CancellationToken ct) =>
        (await OwnSpaces.AsNoTracking().OrderByDescending(s => s.CreatedAt).ToListAsync(ct)).Select(SpaceDto.From);

    [HttpGet("{id:int}")]
    public async Task<ActionResult<SpaceDto>> Get(int id, CancellationToken ct) =>
        await OwnSpaces.AsNoTracking().FirstOrDefaultAsync(s => s.Id == id, ct) is { } space ? SpaceDto.From(space) : NotFound();

    [HttpPost]
    public async Task<ActionResult<SpaceDto>> Create(SpaceInput input, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        if (!await limits.CanAddSpaceAsync(this.UserId(), ct))
            return this.Fail(StatusCodes.Status403Forbidden, "space_limit_reached", "You've used all the spaces in your plan.");

        // Links are unique across all owners, so new ones are handed out one at a time.
        await db.LockAsync("space-slugs", ct);
        var slug = Slug.FromTitle(input.Title);
        var similar = await db.Spaces.Where(s => s.Slug.StartsWith(slug)).Select(s => s.Slug).ToListAsync(ct);

        var space = new Space { OwnerId = this.UserId(), Slug = Slug.MakeUnique(slug, similar.ToHashSet()), Title = "", Ask = "" };
        Apply(input, space);
        db.Spaces.Add(space);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return CreatedAtAction(nameof(Get), new { id = space.Id }, SpaceDto.From(space));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<SpaceDto>> Update(int id, SpaceInput input, CancellationToken ct)
    {
        if (await OwnSpaces.FirstOrDefaultAsync(s => s.Id == id, ct) is not { } space) return NotFound();

        Apply(input, space);
        if (input.Slug is not null) space.Slug = input.Slug;
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException e) when (AppDbContext.IsDuplicate(e)) { return this.Invalid("slug", "That link is already taken."); }
        return SpaceDto.From(space);
    }

    [HttpDelete("{id:int}")]
    [RequireRecentPassword]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        if (await OwnSpaces.FirstOrDefaultAsync(s => s.Id == id, ct) is not { } space) return NotFound();

        // Submissions wait for this lock, so none can add a photo between the list and the delete.
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await db.LockAsync(PlanLimits.TestimonialLock(id), ct);
        var photoKeys = await db.Testimonials.Where(t => t.SpaceId == id && t.PhotoKey != null).Select(t => t.PhotoKey).ToListAsync(ct);
        db.Spaces.Remove(space);
        await db.SaveChangesAsync(ct); // Testimonials and widgets go with it.
        await transaction.CommitAsync(ct);
        photoKeys.ForEach(photos.Delete);
        return NoContent();
    }

    private static void Apply(SpaceInput input, Space space)
    {
        space.Title = input.Title.Trim();
        space.Subtitle = string.IsNullOrWhiteSpace(input.Subtitle) ? null : input.Subtitle.Trim();
        space.Ask = input.Ask.Trim();
        space.Theme = input.Theme;
        space.CollectRating = input.CollectRating;
        space.JobTitleField = input.JobTitleField;
        space.CompanyField = input.CompanyField;
        space.SocialLinkField = input.SocialLinkField;
        space.PhotoField = input.PhotoField;
    }
}
