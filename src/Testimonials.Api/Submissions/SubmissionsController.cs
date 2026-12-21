using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Testimonials.Api.Data;
using Testimonials.Api.Infrastructure;
using Testimonials.Api.Plans;

namespace Testimonials.Api.Submissions;

public record PublicSpaceDto(
    string Title, string? Subtitle, string Ask, Theme Theme, bool CollectRating, FieldSetting JobTitleField,
    FieldSetting CompanyField, FieldSetting SocialLinkField, FieldSetting PhotoField, bool Accepting);

public class SubmissionForm
{
    [Required(ErrorMessage = "Write your testimonial."), MaxLength(2000)]
    public string Text { get; set; } = "";
    [Range(1, 5, ErrorMessage = "Choose 1 to 5 stars.")]
    public byte? Rating { get; set; }
    [Required(ErrorMessage = "Enter your name."), MaxLength(100)]
    public string CustomerName { get; set; } = "";
    [Required(ErrorMessage = "Enter your email."), EmailAddress(ErrorMessage = "Enter a valid email address."), MaxLength(256)]
    public string CustomerEmail { get; set; } = "";
    [MaxLength(100)] public string? JobTitle { get; set; }
    [MaxLength(100)] public string? Company { get; set; }
    [MaxLength(300)] public string? SocialUrl { get; set; }
    public IFormFile? Photo { get; set; }
    public bool ConsentToShare { get; set; }
}

[ApiController]
[AllowAnonymous]
[Route("api/public")]
public class SubmissionsController(AppDbContext db, PlanLimits limits, IPhotoStorage photos) : ControllerBase
{
    private const int MaxPhotoBytes = 2 * 1024 * 1024;

    [HttpGet("spaces/{slug}")]
    public async Task<ActionResult<PublicSpaceDto>> GetSpace(string slug, CancellationToken ct)
    {
        if (await db.Spaces.AsNoTracking().FirstOrDefaultAsync(s => s.Slug == slug, ct) is not { } s) return NotFound();
        return new PublicSpaceDto(s.Title, s.Subtitle, s.Ask, s.Theme, s.CollectRating, s.JobTitleField, s.CompanyField,
            s.SocialLinkField, s.PhotoField, await limits.HasRoomForTestimonialAsync(s, ct));
    }

    [HttpPost("spaces/{slug}/testimonials")]
    [EnableRateLimiting(RateLimits.Submissions)]
    [RequestSizeLimit(MaxPhotoBytes + 1024 * 1024)]
    public async Task<IActionResult> Submit(string slug, [FromForm] SubmissionForm form, CancellationToken ct)
    {
        if (await db.Spaces.AsNoTracking().FirstOrDefaultAsync(s => s.Slug == slug, ct) is not { } space) return NotFound();

        var testimonial = new Testimonial
        {
            SpaceId = space.Id,
            Text = form.Text.Trim(),
            Rating = space.CollectRating ? form.Rating : null,
            CustomerName = form.CustomerName.Trim(),
            CustomerEmail = form.CustomerEmail.Trim(),
            JobTitle = Read(space.JobTitleField, form.JobTitle, nameof(form.JobTitle), "Enter your job title."),
            Company = Read(space.CompanyField, form.Company, nameof(form.Company), "Enter your company."),
            SocialUrl = Read(space.SocialLinkField, form.SocialUrl, nameof(form.SocialUrl), "Enter your social link."),
            ConsentToShare = form.ConsentToShare,
        };
        if (space.CollectRating && form.Rating is null) ModelState.AddModelError(nameof(form.Rating), "Choose 1 to 5 stars.");
        if (testimonial.SocialUrl is { } url && !IsWebAddress(url))
            ModelState.AddModelError(nameof(form.SocialUrl), "Enter a full address that starts with https://.");

        var photo = space.PhotoField == FieldSetting.Off ? null : form.Photo;
        if (photo is null && space.PhotoField == FieldSetting.Required) ModelState.AddModelError(nameof(form.Photo), "Add your photo.");
        if (photo?.Length > MaxPhotoBytes) ModelState.AddModelError(nameof(form.Photo), "Choose a photo of 2 MB or less.");
        if (!ModelState.IsValid) return ValidationProblem();

        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        if (!await limits.CanAddTestimonialAsync(space, ct))
            return this.Fail(StatusCodes.Status409Conflict, "not_accepting", "This page isn't accepting testimonials right now.");

        if (photo is not null && (testimonial.PhotoKey = await photos.SaveAsync(photo, ct)) is null)
            return this.Invalid(nameof(form.Photo), "Choose a JPG, PNG or WebP image.");
        try
        {
            db.Testimonials.Add(testimonial);
            await db.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
        }
        catch
        {
            photos.Delete(testimonial.PhotoKey);
            throw;
        }
        return NoContent();
    }

    [HttpGet("photos/{key}")]
    [ResponseCache(Duration = 31_536_000, Location = ResponseCacheLocation.Any)]
    public IActionResult Photo(string key)
    {
        if (photos.Open(key) is not { } photo) return NotFound();
        Response.Headers.XContentTypeOptions = "nosniff";
        return File(photo.Content, photo.ContentType);
    }

    /// <summary>The value of an optional field. Fields that are off are ignored; a missing required one is an error.</summary>
    private string? Read(FieldSetting setting, string? value, string field, string message)
    {
        if (setting == FieldSetting.Off) return null;
        if (!string.IsNullOrWhiteSpace(value)) return value.Trim();
        if (setting == FieldSetting.Required) ModelState.AddModelError(field, message);
        return null;
    }

    // Anything else, such as javascript:, would run when someone clicks the link.
    private static bool IsWebAddress(string url) =>
        Uri.TryCreate(url, UriKind.Absolute, out var uri) && (uri.Scheme == Uri.UriSchemeHttps || uri.Scheme == Uri.UriSchemeHttp);
}
