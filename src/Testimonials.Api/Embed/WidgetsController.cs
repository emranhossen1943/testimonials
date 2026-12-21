using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Testimonials.Api.Data;
using Testimonials.Api.Infrastructure;

namespace Testimonials.Api.Embed;

public record WidgetInput(
    [Required, MaxLength(60)] string Name,
    WidgetLayout Layout,
    bool DarkMode,
    WidgetAnimation Animation,
    [Required, RegularExpression("#[0-9A-Fa-f]{6}", ErrorMessage = "Use a colour like #1A2B3C.")] string BackgroundColor,
    bool ShowRating);

public record WidgetDto(
    Guid Id, string Name, WidgetLayout Layout, bool DarkMode, WidgetAnimation Animation, string BackgroundColor, bool ShowRating)
{
    public static WidgetDto From(EmbedWidget w) => new(w.Id, w.Name, w.Layout, w.DarkMode, w.Animation, w.BackgroundColor, w.ShowRating);
}

[ApiController]
[Route("api/spaces/{spaceId:int}/widgets")]
public class WidgetsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<WidgetDto>>> List(int spaceId, CancellationToken ct)
    {
        if (!await OwnsSpaceAsync(spaceId, ct)) return NotFound();
        var widgets = await db.EmbedWidgets.AsNoTracking().Where(w => w.SpaceId == spaceId).OrderByDescending(w => w.CreatedAt).ToListAsync(ct);
        return Ok(widgets.Select(WidgetDto.From));
    }

    /// <summary>The testimonials a widget of this space shows, for the live preview.</summary>
    [HttpGet("preview")]
    public async Task<ActionResult<List<EmbedTestimonialDto>>> Preview(int spaceId, CancellationToken ct) =>
        await OwnsSpaceAsync(spaceId, ct) ? await db.WallOfLoveAsync(spaceId, showRating: true, ct) : NotFound();

    [HttpPost]
    public async Task<ActionResult<WidgetDto>> Create(int spaceId, WidgetInput input, CancellationToken ct)
    {
        if (!await OwnsSpaceAsync(spaceId, ct)) return NotFound();
        var widget = new EmbedWidget { SpaceId = spaceId, Name = "", BackgroundColor = "" };
        Apply(input, widget);
        db.EmbedWidgets.Add(widget);
        await db.SaveChangesAsync(ct);
        return StatusCode(StatusCodes.Status201Created, WidgetDto.From(widget));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<WidgetDto>> Update(int spaceId, Guid id, WidgetInput input, CancellationToken ct)
    {
        if (await FindAsync(spaceId, id, ct) is not { } widget) return NotFound();
        Apply(input, widget);
        await db.SaveChangesAsync(ct);
        return WidgetDto.From(widget);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(int spaceId, Guid id, CancellationToken ct)
    {
        if (await FindAsync(spaceId, id, ct) is not { } widget) return NotFound();
        db.EmbedWidgets.Remove(widget);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    private Task<bool> OwnsSpaceAsync(int spaceId, CancellationToken ct)
    {
        var userId = this.UserId();
        return db.Spaces.AnyAsync(s => s.Id == spaceId && s.OwnerId == userId, ct);
    }

    private async Task<EmbedWidget?> FindAsync(int spaceId, Guid id, CancellationToken ct) =>
        await OwnsSpaceAsync(spaceId, ct) ? await db.EmbedWidgets.FirstOrDefaultAsync(w => w.Id == id && w.SpaceId == spaceId, ct) : null;

    private static void Apply(WidgetInput input, EmbedWidget widget)
    {
        widget.Name = input.Name.Trim();
        widget.Layout = input.Layout;
        widget.DarkMode = input.DarkMode;
        widget.Animation = input.Animation;
        widget.BackgroundColor = input.BackgroundColor;
        widget.ShowRating = input.ShowRating;
    }
}
