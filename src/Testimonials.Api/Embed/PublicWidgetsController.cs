using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Testimonials.Api.Data;

namespace Testimonials.Api.Embed;

public record PublicWidgetDto(
    WidgetLayout Layout, bool DarkMode, WidgetAnimation Animation, string BackgroundColor, bool ShowRating,
    List<EmbedTestimonialDto> Testimonials);

[ApiController]
[AllowAnonymous]
[Route("api/public/widgets")]
public class PublicWidgetsController(AppDbContext db) : ControllerBase
{
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<PublicWidgetDto>> Get(Guid id, CancellationToken ct)
    {
        if (await db.EmbedWidgets.AsNoTracking().FirstOrDefaultAsync(w => w.Id == id, ct) is not { } w) return NotFound();
        return new PublicWidgetDto(w.Layout, w.DarkMode, w.Animation, w.BackgroundColor, w.ShowRating,
            await db.WallOfLoveAsync(w.SpaceId, w.ShowRating, ct));
    }
}
