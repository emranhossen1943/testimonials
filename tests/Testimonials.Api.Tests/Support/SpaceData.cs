using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using Testimonials.Api.Data;

namespace Testimonials.Api.Tests.Support;

public static class SpaceData
{
    public static object Input(string title = "Wedding Cakes", bool collectRating = true, string jobTitle = "Off", string company = "Off",
        string socialLink = "Off", string photo = "Off", string? slug = null, string theme = "Sunset") => new
    {
        title, subtitle = "Sweet Crumbs Bakery", ask = "How was your cake?", theme, collectRating,
        jobTitleField = jobTitle, companyField = company, socialLinkField = socialLink, photoField = photo, slug,
    };

    public static async Task<JsonElement> CreateSpaceAsync(this TestUser user, object? input = null) =>
        await (await user.Http.PostAsJsonAsync("/api/spaces", input ?? Input())).ExpectJsonAsync(HttpStatusCode.Created);

    public static int Id(this JsonElement json) => json.GetProperty("id").GetInt32();
    public static string Text(this JsonElement json, string name) => json.GetProperty(name).GetString()!;

    /// <summary>Works directly with the test database.</summary>
    public static async Task<T> WithDbAsync<T>(this ApiFactory factory, Func<AppDbContext, Task<T>> action)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        return await action(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    }

    /// <summary>Adds testimonials directly, optionally changing each one.</summary>
    public static Task AddTestimonialsAsync(this ApiFactory factory, int spaceId, int count, Action<Testimonial, int>? change = null) =>
        factory.WithDbAsync(db =>
        {
            for (var i = 0; i < count; i++)
            {
                var testimonial = new Testimonial { SpaceId = spaceId, Text = "Great", CustomerName = $"Customer {i}", CustomerEmail = $"c{i}@mail.example" };
                change?.Invoke(testimonial, i);
                db.Testimonials.Add(testimonial);
            }
            return db.SaveChangesAsync();
        });

    public static Task SubscribeAsync(this ApiFactory factory, TestUser user, string status = "active") =>
        factory.WithDbAsync(db =>
        {
            db.Subscriptions.Add(new Subscription
            {
                UserId = db.Users.Single(u => u.Email == user.Email).Id, StripeSubscriptionId = $"sub_{Guid.NewGuid():N}",
                Status = status, CurrentPeriodEnd = DateTime.UtcNow.AddDays(30),
            });
            return db.SaveChangesAsync();
        });
}
