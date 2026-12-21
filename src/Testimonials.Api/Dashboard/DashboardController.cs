using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Testimonials.Api.Data;
using Testimonials.Api.Infrastructure;

namespace Testimonials.Api.Dashboard;

public record SpaceUsage(int Id, string Title, string Slug, int Testimonials);

public record DashboardDto(int Testimonials, int UniqueCustomers, double? AverageRating, int WallOfLove, IReadOnlyList<SpaceUsage> Spaces);

/// <summary>Numbers across the signed-in owner's spaces, or for one of them.</summary>
[ApiController]
[Route("api/dashboard")]
public class DashboardController(AppDbContext db, TimeProvider time) : ControllerBase
{
    private IQueryable<Testimonial> OwnTestimonials(int? spaceId)
    {
        var userId = this.UserId();
        return db.Testimonials.Where(t =>
            db.Spaces.Any(s => s.Id == t.SpaceId && s.OwnerId == userId) && (spaceId == null || t.SpaceId == spaceId));
    }

    [HttpGet]
    public async Task<DashboardDto> Get(int? spaceId, CancellationToken ct)
    {
        var userId = this.UserId();
        var testimonials = OwnTestimonials(spaceId);
        return new DashboardDto(
            await testimonials.CountAsync(ct),
            await testimonials.Select(t => t.CustomerEmail.ToLower()).Distinct().CountAsync(ct),
            await testimonials.AverageAsync(t => (double?)t.Rating, ct), // Skips testimonials without a rating.
            await testimonials.CountAsync(t => t.IsOnWallOfLove && !t.IsHidden, ct),
            await db.Spaces.Where(s => s.OwnerId == userId).OrderByDescending(s => s.CreatedAt)
                .Select(s => new SpaceUsage(s.Id, s.Title, s.Slug, db.Testimonials.Count(t => t.SpaceId == s.Id)))
                .ToListAsync(ct));
    }

    /// <param name="days">Days to show, including today. Leave out for all time.</param>
    /// <param name="timeZone">The browser's time zone, such as Asia/Dhaka.</param>
    [HttpGet("chart")]
    public async Task<IReadOnlyList<ChartPoint>> Chart(
        int? spaceId, [Range(1, 366)] int? days, Density density, string? timeZone, CancellationToken ct)
    {
        var zone = ChartBuckets.FindZone(timeZone);
        var now = time.GetUtcNow().UtcDateTime;
        var today = ChartBuckets.DayIn(zone, now);
        // Zones are at most 14 hours from UTC, so one extra day covers them all.
        var since = days is { } d ? now.AddDays(-d - 1) : DateTime.MinValue;

        var moments = await OwnTestimonials(spaceId).Where(t => t.CreatedAt >= since).Select(t => t.CreatedAt).ToListAsync(ct);
        var from = days is { } shown ? today.AddDays(1 - shown)
            : moments.Count > 0 ? ChartBuckets.DayIn(zone, moments.Min()) : today;
        return ChartBuckets.Build(moments, from, today, density, zone);
    }
}
