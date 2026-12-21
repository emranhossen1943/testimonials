using System.Diagnostics;
using System.Text.Json;
using Testimonials.Api.Dashboard;
using Testimonials.Api.Tests.Support;

namespace Testimonials.Api.Tests;

[Collection(ApiCollection.Name)]
public class DashboardTests(ApiFactory factory)
{
    private static async Task<JsonElement> GetAsync(TestUser user, string url) => await (await user.Http.GetAsync(url)).ExpectJsonAsync();

    [Fact]
    public async Task US10_Counters_match_the_sample_world_of_the_data_model()
    {
        var (alice, bilal) = (await factory.RegisterAsync(), await factory.RegisterAsync());
        var cakes = await alice.CreateSpaceAsync();
        var classes = await alice.CreateSpaceAsync(SpaceData.Input("Baking Classes", collectRating: false));
        var projects = await bilal.CreateSpaceAsync(SpaceData.Input("Client Projects"));

        await factory.AddTestimonialsAsync(cakes.Id(), 4, (t, i) =>
        {
            t.CustomerEmail = new[] { "maya@mail.example", "omar@mail.example", "Maya@Mail.example", "omar@mail.example" }[i];
            t.Rating = new byte?[] { 5, 4, null, 3 }[i];
            t.IsOnWallOfLove = i <= 1;
            t.IsHidden = i == 1; // Hidden wins, as in embeds.
        });
        await factory.AddTestimonialsAsync(classes.Id(), 2, (t, i) => t.CustomerEmail = new[] { "maya@mail.example", "lena@mail.example" }[i]);
        await factory.AddTestimonialsAsync(projects.Id(), 1, (t, _) => t.CustomerEmail = "maya@mail.example");

        var all = await GetAsync(alice, "/api/dashboard");
        Assert.Equal((6, 3, 4.0, 1), (all.GetProperty("testimonials").GetInt32(), all.GetProperty("uniqueCustomers").GetInt32(),
            all.GetProperty("averageRating").GetDouble(), all.GetProperty("wallOfLove").GetInt32()));
        Assert.Equal([2, 4], all.GetProperty("spaces").EnumerateArray().Select(s => s.GetProperty("testimonials").GetInt32()));

        var one = await GetAsync(alice, $"/api/dashboard?spaceId={classes.Id()}");
        Assert.Equal((2, JsonValueKind.Null), (one.GetProperty("testimonials").GetInt32(), one.GetProperty("averageRating").ValueKind));
        var others = await GetAsync(alice, $"/api/dashboard?spaceId={projects.Id()}");
        Assert.Equal(0, others.GetProperty("testimonials").GetInt32()); // Not her space, so nothing is counted.
    }

    [Fact]
    public async Task US10_The_chart_covers_the_range_and_all_time()
    {
        var user = await factory.RegisterAsync();
        var space = await user.CreateSpaceAsync();
        await factory.AddTestimonialsAsync(space.Id(), 3, (t, i) => t.CreatedAt = DateTime.UtcNow.AddDays(new[] { 0, -3, -70 }[i]));

        async Task<(int Points, int Sum)> ChartAsync(string query)
        {
            var points = (await GetAsync(user, $"/api/dashboard/chart?timeZone=UTC&{query}")).EnumerateArray().ToArray();
            return (points.Length, points.Sum(p => p.GetProperty("count").GetInt32()));
        }
        Assert.Equal((7, 2), await ChartAsync("days=7&density=Daily"));
        Assert.Equal((90, 3), await ChartAsync("days=90&density=Daily"));
        Assert.Equal(3, (await ChartAsync("density=Monthly")).Sum);
        Assert.Equal((71, 3), await ChartAsync("density=Daily"));
    }

    [Fact]
    public void US10_Days_follow_the_viewers_time_zone()
    {
        DateTime[] moments = [new(2026, 12, 1, 19, 30, 0, DateTimeKind.Utc), new(2026, 12, 2, 8, 0, 0, DateTimeKind.Utc)];
        int[] Counts(string zone) => [.. ChartBuckets.Build(moments, new(2026, 12, 1), new(2026, 12, 3), Density.Daily, ChartBuckets.FindZone(zone)).Select(p => p.Count)];
        Assert.Equal([0, 2, 0], Counts("Asia/Dhaka"));
        Assert.Equal([1, 1, 0], Counts("UTC"));
        Assert.Equal([1, 1, 0], Counts("Not/AZone"));
    }

    [Fact]
    public void US10_Weeks_start_on_monday_and_empty_ones_show_as_zero()
    {
        DateTime[] moments = [new(2026, 11, 29, 12, 0, 0, DateTimeKind.Utc), new(2026, 11, 30, 12, 0, 0, DateTimeKind.Utc), new(2026, 12, 15, 12, 0, 0, DateTimeKind.Utc)];
        var weeks = ChartBuckets.Build(moments, new(2026, 11, 25), new(2026, 12, 15), Density.Weekly, TimeZoneInfo.Utc);
        Assert.Equal([new(new(2026, 11, 23), 1), new(new(2026, 11, 30), 1), new(new(2026, 12, 7), 0), new(new(2026, 12, 14), 1)], weeks);
        var months = ChartBuckets.Build(moments, new(2026, 11, 25), new(2026, 12, 15), Density.Monthly, TimeZoneInfo.Utc);
        Assert.Equal([new(new(2026, 11, 1), 2), new(new(2026, 12, 1), 1)], months);
    }

    [Fact]
    public async Task NFR3_The_dashboard_is_quick_with_1000_testimonials()
    {
        var user = await factory.RegisterAsync();
        await factory.AddTestimonialsAsync((await user.CreateSpaceAsync()).Id(), 1000, (t, i) => t.CreatedAt = DateTime.UtcNow.AddHours(-i));
        foreach (var url in new[] { "/api/dashboard", "/api/dashboard/chart?density=Daily&timeZone=Asia/Dhaka" })
        {
            await GetAsync(user, url); // Warm-up.
            var watch = Stopwatch.StartNew();
            await GetAsync(user, url);
            Assert.True(watch.ElapsedMilliseconds < 500, $"{url} took {watch.ElapsedMilliseconds} ms");
        }
    }
}
