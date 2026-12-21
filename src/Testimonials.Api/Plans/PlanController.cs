using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Testimonials.Api.Data;
using Testimonials.Api.Infrastructure;

namespace Testimonials.Api.Plans;

public record PlanDto(string Name, int SpaceLimit, int TestimonialLimit, int SpacesUsed);

[ApiController]
[Route("api/plan")]
public class PlanController(PlanLimits limits, AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<PlanDto> Get(CancellationToken ct)
    {
        var userId = this.UserId();
        var plan = await limits.GetPlanAsync(userId, ct);
        return new PlanDto(plan.Name, plan.SpaceLimit, plan.TestimonialLimit, await db.Spaces.CountAsync(s => s.OwnerId == userId, ct));
    }
}
