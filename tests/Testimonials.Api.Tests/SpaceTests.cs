using System.Net;
using System.Net.Http.Json;
using Testimonials.Api.Spaces;
using Testimonials.Api.Tests.Support;

namespace Testimonials.Api.Tests;

[Collection(ApiCollection.Name)]
public class SpaceTests(ApiFactory factory)
{
    [Fact]
    public async Task US4_A_space_keeps_its_settings()
    {
        var user = await factory.RegisterAsync();
        var created = await user.CreateSpaceAsync(SpaceData.Input(title: "  Client Projects ", jobTitle: "Required", company: "Optional"));

        var space = await (await user.Http.GetAsync($"/api/spaces/{created.Id()}")).ExpectJsonAsync();
        Assert.Equal("Client Projects", space.Text("title"));
        Assert.Equal(("Required", "Optional", "Off", "Off"),
            (space.Text("jobTitleField"), space.Text("companyField"), space.Text("socialLinkField"), space.Text("photoField")));
        Assert.Equal("Sunset", space.Text("theme"));
        Assert.EndsWith("Z", space.Text("createdAt"));
    }

    [Fact]
    public async Task US4_Invalid_input_is_refused()
    {
        var user = await factory.RegisterAsync();
        foreach (var input in new[]
                 {
                     SpaceData.Input(title: "   "), SpaceData.Input(title: new string('x', 101)),
                     SpaceData.Input(theme: "Neon"), SpaceData.Input(photo: "Sometimes"),
                 })
            await (await user.Http.PostAsJsonAsync("/api/spaces", input)).ExpectAsync(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task US4_US5_Links_are_unique_and_survive_renames()
    {
        var (alice, bilal) = (await factory.RegisterAsync(), await factory.RegisterAsync());
        var title = $"Cakes {Guid.NewGuid():N}";
        var first = await alice.CreateSpaceAsync(SpaceData.Input(title));
        var second = await bilal.CreateSpaceAsync(SpaceData.Input(title));
        Assert.Equal($"{first.Text("slug")}-2", second.Text("slug"));

        var url = $"/api/spaces/{first.Id()}";
        var renamed = await (await alice.Http.PutAsJsonAsync(url, SpaceData.Input("Party Cakes"))).ExpectJsonAsync();
        Assert.Equal(("Party Cakes", first.Text("slug")), (renamed.Text("title"), renamed.Text("slug")));

        await (await alice.Http.PutAsJsonAsync(url, SpaceData.Input(slug: second.Text("slug")))).ExpectAsync(HttpStatusCode.BadRequest);
        await (await alice.Http.PutAsJsonAsync(url, SpaceData.Input(slug: "Not A Link"))).ExpectAsync(HttpStatusCode.BadRequest);
        await (await alice.Http.PutAsJsonAsync(url, SpaceData.Input(slug: ""))).ExpectAsync(HttpStatusCode.BadRequest);
        var custom = $"custom-{Guid.NewGuid():N}";
        Assert.Equal(custom, (await (await alice.Http.PutAsJsonAsync(url, SpaceData.Input("Tea Party", slug: custom))).ExpectJsonAsync()).Text("slug"));

        // The public page shows the change at once, and the old link is gone.
        Assert.Equal("Tea Party", (await (await bilal.Http.GetAsync($"/api/public/spaces/{custom}")).ExpectJsonAsync()).Text("title"));
        await (await bilal.Http.GetAsync($"/api/public/spaces/{first.Text("slug")}")).ExpectAsync(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task US5_People_cannot_reach_spaces_of_others()
    {
        var (alice, bilal) = (await factory.RegisterAsync(), await factory.RegisterAsync());
        var url = $"/api/spaces/{(await alice.CreateSpaceAsync()).Id()}";
        await bilal.ConfirmPasswordAsync();

        await (await bilal.Http.GetAsync(url)).ExpectAsync(HttpStatusCode.NotFound);
        await (await bilal.Http.PutAsJsonAsync(url, SpaceData.Input())).ExpectAsync(HttpStatusCode.NotFound);
        await (await bilal.Http.DeleteAsync(url)).ExpectAsync(HttpStatusCode.NotFound);
        Assert.Equal(0, (await (await bilal.Http.GetAsync("/api/spaces")).ExpectJsonAsync()).GetArrayLength());
    }

    [Fact]
    public async Task US5_Deleting_needs_the_password()
    {
        var user = await factory.RegisterAsync();
        var url = $"/api/spaces/{(await user.CreateSpaceAsync()).Id()}";

        await (await user.Http.DeleteAsync(url)).ExpectCodeAsync(HttpStatusCode.Forbidden, "password_confirmation_required");
        await user.ConfirmPasswordAsync();
        await (await user.Http.DeleteAsync(url)).ExpectAsync(HttpStatusCode.NoContent);
        await (await user.Http.GetAsync(url)).ExpectAsync(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task US5_Parallel_requests_cannot_pass_the_free_limit()
    {
        var user = await factory.RegisterAsync();
        var responses = await Task.WhenAll(Enumerable.Range(0, 8).Select(_ => user.Http.PostAsJsonAsync("/api/spaces", SpaceData.Input())));

        Assert.Equal(3, responses.Count(r => r.StatusCode == HttpStatusCode.Created));
        await responses.First(r => r.StatusCode != HttpStatusCode.Created).ExpectCodeAsync(HttpStatusCode.Forbidden, "space_limit_reached");
        var plan = await (await user.Http.GetAsync("/api/plan")).ExpectJsonAsync();
        Assert.Equal(("Free", 3, 3), (plan.Text("name"), plan.GetProperty("spaceLimit").GetInt32(), plan.GetProperty("spacesUsed").GetInt32()));
    }

    [Theory]
    [InlineData("active", "Pro")]
    [InlineData("trialing", "Pro")]
    [InlineData("past_due", "Pro")]
    [InlineData("canceled", "Free")]
    [InlineData("incomplete", "Free")]
    [InlineData("unpaid", "Free")]
    public async Task The_plan_follows_the_subscription_status(string status, string plan)
    {
        var user = await factory.RegisterAsync();
        await factory.SubscribeAsync(user, status);
        Assert.Equal(plan, (await (await user.Http.GetAsync("/api/plan")).ExpectJsonAsync()).Text("name"));
    }

    [Theory]
    [InlineData("Crème & Cakes!", "creme-cakes")]
    [InlineData("  --Hello   World-- ", "hello-world")]
    public void Links_come_from_the_title(string title, string slug) => Assert.Equal(slug, Slug.FromTitle(title));

    [Theory]
    [InlineData("মায়ার কেক")]
    [InlineData("A")]
    public void Titles_without_enough_latin_letters_get_a_random_link(string title) => Assert.Matches("^space-[a-z0-9]{6}$", Slug.FromTitle(title));
}
