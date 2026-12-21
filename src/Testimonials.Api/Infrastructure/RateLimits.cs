using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;

namespace Testimonials.Api.Infrastructure;

public static class RateLimits
{
    public const string Emails = "emails";
    public const string Submissions = "submissions";

    public static IServiceCollection AddRateLimits(this IServiceCollection services, IConfiguration configuration) =>
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            AddPerMinute(options, Emails, configuration.GetValue("RateLimits:EmailsPerMinute", 10));
            AddPerMinute(options, Submissions, configuration.GetValue("RateLimits:SubmissionsPerMinute", 5));
        });

    private static void AddPerMinute(RateLimiterOptions options, string policy, int limit) =>
        options.AddPolicy(policy, context => RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = limit, Window = TimeSpan.FromMinutes(1) }));
}
