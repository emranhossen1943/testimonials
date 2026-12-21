using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Testimonials.Api.Data;
using Testimonials.Api.Tests.Support;

namespace Testimonials.Api.Tests;

[Collection(ApiCollection.Name)]
public class EmbedTests(ApiFactory factory)
{
    private static object Input(string? name = "Homepage grid", string layout = "Masonry", string animation = "Fade",
        string? backgroundColor = "#F4F6F5", bool showRating = true) => new
    {
        name, layout, darkMode = true, animation, backgroundColor, showRating,
    };

    private static string Url(JsonElement space) => $"/api/spaces/{space.Id()}/widgets";

    private static async Task<JsonElement> CreateAsync(TestUser user, JsonElement space, object? input = null) =>
        await (await user.Http.PostAsJsonAsync(Url(space), input ?? Input())).ExpectJsonAsync(HttpStatusCode.Created);

    private Task AddAsync(JsonElement space, params Testimonial[] testimonials) => factory.WithDbAsync(db =>
    {
        foreach (var testimonial in testimonials) testimonial.SpaceId = space.Id();
        db.Testimonials.AddRange(testimonials);
        return db.SaveChangesAsync();
    });

    /// <summary>A testimonial that is on the wall of love.</summary>
    private static Testimonial Loved(string name, int daysAgo = 0, bool favorite = false, bool hidden = false) => new()
    {
        Text = $"{name} was happy", Rating = 5, CustomerName = name, CustomerEmail = $"{name}@mail.example", IsOnWallOfLove = true,
        IsFavorite = favorite, IsHidden = hidden, CreatedAt = DateTime.UtcNow.AddDays(-daysAgo),
    };

    private static string[] Names(JsonElement testimonials) => [.. testimonials.EnumerateArray().Select(t => t.Text("customerName"))];

    [Fact]
    public async Task US9_A_widget_can_be_created_changed_and_deleted()
    {
        var user = await factory.RegisterAsync();
        var space = await user.CreateSpaceAsync();
        using var visitor = factory.CreateClient();

        var widget = await CreateAsync(user, space, Input("  Homepage grid "));
        Assert.Equal(("Homepage grid", "Masonry", "Fade", "#F4F6F5"),
            (widget.Text("name"), widget.Text("layout"), widget.Text("animation"), widget.Text("backgroundColor")));
        var id = widget.Text("id");
        Assert.Equal('4', id[14]); // Version 4 is random.

        await (await user.Http.PutAsJsonAsync($"{Url(space)}/{id}", Input("Pricing page", "Carousel", "None", "#1a2b3c"))).ExpectAsync(HttpStatusCode.OK);
        var list = await (await user.Http.GetAsync(Url(space))).ExpectJsonAsync();
        Assert.Equal((id, "Pricing page"), (list[0].Text("id"), list[0].Text("name")));
        var shown = await (await visitor.GetAsync($"/api/public/widgets/{id}")).ExpectJsonAsync();
        Assert.Equal(("Carousel", "None", "#1a2b3c"), (shown.Text("layout"), shown.Text("animation"), shown.Text("backgroundColor")));
        Assert.True(shown.GetProperty("darkMode").GetBoolean());

        await (await user.Http.DeleteAsync($"{Url(space)}/{id}")).ExpectAsync(HttpStatusCode.NoContent);
        await (await visitor.GetAsync($"/api/public/widgets/{id}")).ExpectAsync(HttpStatusCode.NotFound);
        await (await visitor.GetAsync($"/api/public/widgets/{Guid.NewGuid()}")).ExpectAsync(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task US9_Invalid_settings_are_refused()
    {
        var user = await factory.RegisterAsync();
        var space = await user.CreateSpaceAsync();
        foreach (var input in new[]
                 {
                     Input(name: " "), Input(name: null), Input(name: new string('x', 61)), Input(layout: "Pyramid"), Input(animation: "Explode"),
                     Input(backgroundColor: null), Input(backgroundColor: "red"), Input(backgroundColor: "#12345"), Input(backgroundColor: "#12345G"),
                     Input(backgroundColor: "#123456;"),
                 })
            await (await user.Http.PostAsJsonAsync(Url(space), input)).ExpectAsync(HttpStatusCode.BadRequest);
        Assert.Equal(0, (await (await user.Http.GetAsync(Url(space))).ExpectJsonAsync()).GetArrayLength());
    }

    [Fact]
    public async Task US9_People_cannot_reach_widgets_of_others()
    {
        var (alice, bilal) = (await factory.RegisterAsync(), await factory.RegisterAsync());
        var (cakes, projects) = (await alice.CreateSpaceAsync(), await bilal.CreateSpaceAsync());
        var id = (await CreateAsync(alice, cakes)).Text("id");
        using var visitor = factory.CreateClient();

        await (await bilal.Http.GetAsync(Url(cakes))).ExpectAsync(HttpStatusCode.NotFound);
        await (await bilal.Http.GetAsync($"{Url(cakes)}/preview")).ExpectAsync(HttpStatusCode.NotFound);
        await (await bilal.Http.PostAsJsonAsync(Url(cakes), Input())).ExpectAsync(HttpStatusCode.NotFound);
        foreach (var space in new[] { cakes, projects }) // Also not through a space of their own.
        {
            await (await bilal.Http.PutAsJsonAsync($"{Url(space)}/{id}", Input())).ExpectAsync(HttpStatusCode.NotFound);
            await (await bilal.Http.DeleteAsync($"{Url(space)}/{id}")).ExpectAsync(HttpStatusCode.NotFound);
        }
        await (await visitor.GetAsync(Url(cakes))).ExpectAsync(HttpStatusCode.Unauthorized);
        await (await visitor.GetAsync($"{Url(cakes)}/preview")).ExpectAsync(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task US9_US8_Embeds_show_the_wall_of_love_favorites_first_and_nothing_hidden()
    {
        var user = await factory.RegisterAsync();
        var (space, other) = (await user.CreateSpaceAsync(), await user.CreateSpaceAsync());
        var notLoved = Loved("Tom");
        notLoved.IsOnWallOfLove = false;
        await AddAsync(space, Loved("Priya", daysAgo: 2), Loved("Ken", daysAgo: 1), Loved("Sara", daysAgo: 9, favorite: true),
            Loved("Jon", favorite: true, hidden: true), notLoved);
        await AddAsync(other, Loved("Lena"));
        var id = (await CreateAsync(user, space)).Text("id");
        using var visitor = factory.CreateClient();

        var shown = await (await visitor.GetAsync($"/api/public/widgets/{id}")).ExpectJsonAsync();
        Assert.Equal(["Sara", "Ken", "Priya"], Names(shown.GetProperty("testimonials")));
        Assert.Equal(["Sara", "Ken", "Priya"], Names(await (await user.Http.GetAsync($"{Url(space)}/preview")).ExpectJsonAsync()));
    }

    [Fact]
    public async Task US9_Embeds_reveal_only_what_they_show()
    {
        var user = await factory.RegisterAsync();
        var space = await user.CreateSpaceAsync();
        var maya = Loved("Maya");
        (maya.JobTitle, maya.Company, maya.SocialUrl, maya.PhotoKey) = ("Baker", "Acme", "https://example.com/maya", $"{Guid.NewGuid():N}.png");
        await AddAsync(space, maya);
        var (rated, unrated) = ((await CreateAsync(user, space)).Text("id"), (await CreateAsync(user, space, Input(showRating: false))).Text("id"));
        using var visitor = factory.CreateClient();

        var body = await (await visitor.GetAsync($"/api/public/widgets/{rated}")).ExpectAsync(HttpStatusCode.OK);
        Assert.DoesNotContain("mail.example", body);
        Assert.DoesNotContain("Homepage grid", body);
        var testimonial = JsonDocument.Parse(body).RootElement.GetProperty("testimonials")[0];
        Assert.Equal(["text", "rating", "customerName", "jobTitle", "company", "socialUrl", "photoUrl"], testimonial.EnumerateObject().Select(p => p.Name));
        Assert.Equal((5, $"/api/public/photos/{maya.PhotoKey}"), (testimonial.GetProperty("rating").GetInt32(), testimonial.Text("photoUrl")));

        var without = await (await visitor.GetAsync($"/api/public/widgets/{unrated}")).ExpectJsonAsync();
        Assert.Equal(JsonValueKind.Null, without.GetProperty("testimonials")[0].GetProperty("rating").ValueKind);
    }

    [Fact]
    public async Task US9_Deleting_a_space_deletes_its_widgets()
    {
        var user = await factory.RegisterAsync();
        var space = await user.CreateSpaceAsync();
        var id = (await CreateAsync(user, space)).Text("id");

        await user.ConfirmPasswordAsync();
        await (await user.Http.DeleteAsync($"/api/spaces/{space.Id()}")).ExpectAsync(HttpStatusCode.NoContent);
        Assert.False(await factory.WithDbAsync(db => db.EmbedWidgets.AnyAsync(w => w.Id == Guid.Parse(id))));
    }
}
