using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Testimonials.Api.Data;
using Testimonials.Api.Tests.Support;

namespace Testimonials.Api.Tests;

[Collection(ApiCollection.Name)]
public class SubmissionTests(ApiFactory factory)
{
    private Task<Testimonial[]> StoredAsync(int spaceId) =>
        factory.WithDbAsync(db => db.Testimonials.AsNoTracking().Where(t => t.SpaceId == spaceId).ToArrayAsync());

    private Task FillAsync(int spaceId, int count) => factory.WithDbAsync(db =>
    {
        db.Testimonials.AddRange(Enumerable.Range(0, count).Select(i =>
            new Testimonial { SpaceId = spaceId, Text = "Great", CustomerName = $"Customer {i}", CustomerEmail = $"c{i}@mail.example" }));
        return db.SaveChangesAsync();
    });

    [Fact]
    public async Task US6_Anyone_can_open_the_page_and_submit()
    {
        var space = await (await factory.RegisterAsync()).CreateSpaceAsync();
        using var customer = factory.CreateClient();

        var page = await (await customer.GetAsync($"/api/public/spaces/{space.Text("slug")}")).ExpectJsonAsync();
        Assert.Equal(("Wedding Cakes", "How was your cake?", "Sunset"), (page.Text("title"), page.Text("ask"), page.Text("theme")));
        Assert.True(page.GetProperty("accepting").GetBoolean());
        Assert.False(page.TryGetProperty("ownerId", out _));

        await customer.SubmitOkAsync(space, ("consentToShare", "true"), ("isOnWallOfLove", "true"));
        await customer.SubmitOkAsync(space);

        var stored = await StoredAsync(space.Id());
        Assert.Equal([true, false], stored.OrderBy(t => t.Id).Select(t => t.ConsentToShare));
        var first = stored.MinBy(t => t.Id)!;
        Assert.Equal(("মায়া রহমান", "Guests are still talking about it! 🎂", (byte?)5), (first.CustomerName, first.Text, first.Rating));
        Assert.All(stored, t => Assert.False(t.IsFavorite || t.IsOnWallOfLove || t.IsHidden));

        await (await customer.GetAsync("/api/public/spaces/no-such-space")).ExpectAsync(HttpStatusCode.NotFound);
    }

    [Theory]
    [InlineData("text", " ")]
    [InlineData("customerName", null)]
    [InlineData("customerEmail", "not-an-email")]
    [InlineData("rating", null)]
    [InlineData("rating", "6")]
    [InlineData("jobTitle", " ")]
    [InlineData("socialUrl", "javascript:alert(1)")]
    [InlineData("socialUrl", "example.com")]
    public async Task US6_Missing_and_invalid_fields_are_refused(string field, string? value)
    {
        var space = await (await factory.RegisterAsync()).CreateSpaceAsync(SpaceData.Input(jobTitle: "Required", socialLink: "Optional"));
        using var customer = factory.CreateClient();

        var response = await customer.SubmitAsync(space, Submission.Form(null, ("jobTitle", "Baker"), (field, value)));
        var errors = (await response.ExpectJsonAsync(HttpStatusCode.BadRequest)).GetProperty("errors");
        Assert.Contains(errors.EnumerateObject(), e => e.Name.Equals(field, StringComparison.OrdinalIgnoreCase));
        Assert.Empty(await StoredAsync(space.Id()));
    }

    [Fact]
    public async Task US6_Fields_and_ratings_that_are_off_are_not_stored()
    {
        var space = await (await factory.RegisterAsync()).CreateSpaceAsync(SpaceData.Input(collectRating: false));
        using var customer = factory.CreateClient();

        var form = Submission.Form(Submission.Png, ("jobTitle", "Baker"), ("company", "Acme"), ("socialUrl", "https://example.com"));
        await (await customer.SubmitAsync(space, form)).ExpectAsync(HttpStatusCode.NoContent);

        var stored = Assert.Single(await StoredAsync(space.Id()));
        Assert.Equal((null, null, null, null, null), (stored.Rating, stored.JobTitle, stored.Company, stored.SocialUrl, stored.PhotoKey));
    }

    [Fact]
    public async Task US6_Photos_are_checked_served_and_deleted_with_the_space()
    {
        var owner = await factory.RegisterAsync();
        var space = await owner.CreateSpaceAsync(SpaceData.Input(photo: "Required"));
        using var customer = factory.CreateClient();

        await (await customer.SubmitAsync(space)).ExpectAsync(HttpStatusCode.BadRequest);
        await (await customer.SubmitAsync(space, Submission.Form("<script>alert(1)</script>"u8.ToArray()))).ExpectAsync(HttpStatusCode.BadRequest);
        await (await customer.SubmitAsync(space, Submission.Form([.. Submission.Png, .. new byte[2 * 1024 * 1024]]))).ExpectAsync(HttpStatusCode.BadRequest);
        await (await customer.SubmitAsync(space, Submission.Form(Submission.Png))).ExpectAsync(HttpStatusCode.NoContent);

        var key = Assert.Single(await StoredAsync(space.Id())).PhotoKey!;
        Assert.Matches("^[0-9a-f]{32}\\.png$", key); // From the contents, although the upload was named photo.jpg.
        var photo = await customer.GetAsync($"/api/public/photos/{key}");
        Assert.Equal("image/png", photo.Content.Headers.ContentType?.MediaType);
        Assert.Equal(Submission.Png, await photo.Content.ReadAsByteArrayAsync());
        await (await customer.GetAsync("/api/public/photos/..%2F..%2Fappsettings.json")).ExpectAsync(HttpStatusCode.NotFound);

        await owner.ConfirmPasswordAsync();
        await (await owner.Http.DeleteAsync($"/api/spaces/{space.Id()}")).ExpectAsync(HttpStatusCode.NoContent);
        await (await customer.GetAsync($"/api/public/photos/{key}")).ExpectAsync(HttpStatusCode.NotFound);
        Assert.Empty(await StoredAsync(space.Id()));
    }

    [Fact]
    public async Task US6_A_full_space_stops_accepting_even_for_parallel_submissions()
    {
        var owner = await factory.RegisterAsync();
        var space = await owner.CreateSpaceAsync();
        await FillAsync(space.Id(), 99);
        using var customer = factory.CreateClient();

        var responses = await Task.WhenAll(Enumerable.Range(0, 6).Select(_ => customer.SubmitAsync(space)));
        Assert.Equal(1, responses.Count(r => r.StatusCode == HttpStatusCode.NoContent));
        await responses.First(r => r.StatusCode != HttpStatusCode.NoContent).ExpectCodeAsync(HttpStatusCode.Conflict, "not_accepting");
        Assert.Equal(100, (await StoredAsync(space.Id())).Length);

        var url = $"/api/public/spaces/{space.Text("slug")}";
        Assert.False((await (await customer.GetAsync(url)).ExpectJsonAsync()).GetProperty("accepting").GetBoolean());
        await factory.SubscribeAsync(owner); // Pro allows 1,000.
        Assert.True((await (await customer.GetAsync(url)).ExpectJsonAsync()).GetProperty("accepting").GetBoolean());
        await customer.SubmitOkAsync(space);
    }

    [Fact]
    public async Task US6_Submissions_are_rate_limited()
    {
        await using var limited = factory.WithWebHostBuilder(builder => builder.UseSetting("RateLimits:SubmissionsPerMinute", "5"));
        var space = await (await factory.RegisterAsync()).CreateSpaceAsync();
        using var customer = limited.CreateClient();
        for (var i = 0; i < 5; i++) await customer.SubmitOkAsync(space);
        await (await customer.SubmitAsync(space)).ExpectAsync(HttpStatusCode.TooManyRequests);
    }

    [Fact]
    public async Task The_database_refuses_impossible_ratings()
    {
        var space = await (await factory.RegisterAsync()).CreateSpaceAsync();
        await Assert.ThrowsAsync<DbUpdateException>(() => factory.WithDbAsync(db =>
        {
            db.Testimonials.Add(new Testimonial { SpaceId = space.Id(), Text = "x", CustomerName = "x", CustomerEmail = "x@x.example", Rating = 9 });
            return db.SaveChangesAsync();
        }));
    }
}
