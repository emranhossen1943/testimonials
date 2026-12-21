namespace Testimonials.Api.Dashboard;

public enum Density { Daily, Weekly, Monthly }

public record ChartPoint(DateOnly Start, int Count);

/// <summary>Counts moments per day, week or month as the viewer's calendar sees them.</summary>
public static class ChartBuckets
{
    /// <param name="from">First day to show. Earlier moments are left out.</param>
    /// <param name="to">Last day to show, normally the viewer's today.</param>
    public static IReadOnlyList<ChartPoint> Build(
        IEnumerable<DateTime> utcMoments, DateOnly from, DateOnly to, Density density, TimeZoneInfo zone)
    {
        var counts = utcMoments
            .Select(moment => DayIn(zone, moment))
            .Where(day => day >= from && day <= to)
            .CountBy(day => StartOf(day, density))
            .ToDictionary();

        var points = new List<ChartPoint>();
        for (var start = StartOf(from, density); start <= to; start = Next(start, density))
            points.Add(new ChartPoint(start, counts.GetValueOrDefault(start))); // Empty ones count as 0.
        return points;
    }

    public static DateOnly DayIn(TimeZoneInfo zone, DateTime utc) => DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(utc, zone));

    /// <summary>The zone the browser named, or UTC if there is no such zone.</summary>
    public static TimeZoneInfo FindZone(string? name) =>
        name is not null && TimeZoneInfo.TryFindSystemTimeZoneById(name, out var zone) ? zone : TimeZoneInfo.Utc;

    private static DateOnly StartOf(DateOnly day, Density density) => density switch
    {
        Density.Weekly => day.AddDays(-(((int)day.DayOfWeek + 6) % 7)), // Monday
        Density.Monthly => new DateOnly(day.Year, day.Month, 1),
        _ => day,
    };

    private static DateOnly Next(DateOnly start, Density density) => density switch
    {
        Density.Weekly => start.AddDays(7),
        Density.Monthly => start.AddMonths(1),
        _ => start.AddDays(1),
    };
}
