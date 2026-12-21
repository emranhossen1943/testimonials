using System.Diagnostics;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Testimonials.Api.Data;
using Testimonials.Api.Tests.Support;

namespace Testimonials.Api.Tests;

[Collection(ApiCollection.Name)]
public class InboxTests(ApiFactory factory)
{
    private static async Task<JsonElement> InboxAsync(TestUser user, JsonElement space, string query = "") =>
        await (await user.Http.GetAsync($"/api/spaces/{space.Id()}/testimonials{query}")).ExpectJsonAsync();

    private static string[] Names(JsonElement inbox) => [.. inbox.GetProperty("items").EnumerateArray().Select(t => t.Text("customerName"))];

    private static string Url(JsonElement space, JsonElement testimonial) => $"/api/spaces/{space.Id()}/testimonials/{testimonial.Id()}";

    [Fact]
    public async Task US7_US8_Favorites_come_first_and_filters_and_flags_work()
    {
        var owner = await factory.RegisterAsync();
        var space = await owner.CreateSpaceAsync();
        foreach (var name in new[] { "Sara", "Tom", "Priya" }) await owner.Http.SubmitOkAsync(space, ("customerName", name));
        var inbox = await InboxAsync(owner, space);
        Assert.Equal(["Priya", "Tom", "Sara"], Names(inbox));

        var sara = inbox.GetProperty("items")[2];
        await (await owner.Http.PatchAsJsonAsync(Url(space, sara), new { isFavorite = true })).ExpectAsync(HttpStatusCode.OK);
        await (await owner.Http.PatchAsJsonAsync(Url(space, sara), new { isOnWallOfLove = true })).ExpectAsync(HttpStatusCode.OK);
        await (await owner.Http.PatchAsJsonAsync(Url(space, sara), new { isHidden = true })).ExpectAsync(HttpStatusCode.OK);
        Assert.Equal(["Sara", "Priya", "Tom"], Names(await InboxAsync(owner, space)));
        foreach (var filter in new[] { "Favorites", "WallOfLove", "Hidden" })
            Assert.Equal(["Sara"], Names(await InboxAsync(owner, space, $"?filter={filter}")));

        var shown = await (await owner.Http.PatchAsJsonAsync(Url(space, sara), new { isHidden = false })).ExpectJsonAsync();
        Assert.True(shown.GetProperty("isFavorite").GetBoolean() && shown.GetProperty("isOnWallOfLove").GetBoolean());
    }

    [Fact]
    public async Task US8_Editing_corrects_but_never_invents_a_rating()
    {
        var owner = await factory.RegisterAsync();
        var rated = await owner.CreateSpaceAsync();
        var unrated = await owner.CreateSpaceAsync(SpaceData.Input(collectRating: false));
        await owner.Http.SubmitOkAsync(rated);
        await owner.Http.SubmitOkAsync(unrated);
        static object Edit(int? rating, string text = "Fixed", string? socialUrl = null) => new { text, rating, customerName = "Maya", socialUrl };

        var url = Url(rated, (await InboxAsync(owner, rated)).GetProperty("items")[0]);
        var saved = await (await owner.Http.PutAsJsonAsync(url, Edit(4))).ExpectJsonAsync();
        Assert.Equal(("Fixed", "Maya", 4), (saved.Text("text"), saved.Text("customerName"), saved.GetProperty("rating").GetInt32()));
        foreach (var bad in new[] { Edit(null), Edit(0), Edit(4, text: " "), Edit(4, socialUrl: "javascript:alert(1)") })
            await (await owner.Http.PutAsJsonAsync(url, bad)).ExpectAsync(HttpStatusCode.BadRequest);

        url = Url(unrated, (await InboxAsync(owner, unrated)).GetProperty("items")[0]);
        await (await owner.Http.PutAsJsonAsync(url, Edit(5))).ExpectAsync(HttpStatusCode.BadRequest);
        await (await owner.Http.PutAsJsonAsync(url, Edit(null))).ExpectAsync(HttpStatusCode.OK);
    }

    [Fact]
    public async Task US8_Deleting_removes_the_testimonial_and_its_photo()
    {
        var owner = await factory.RegisterAsync();
        var space = await owner.CreateSpaceAsync(SpaceData.Input(photo: "Optional"));
        for (var i = 0; i < 2; i++) await owner.Http.SubmitAsync(space, Submission.Form(Submission.Png));
        var items = (await InboxAsync(owner, space)).GetProperty("items");

        await (await owner.Http.DeleteAsync($"{Url(space, items[0])}/photo")).ExpectAsync(HttpStatusCode.NoContent);
        await (await owner.Http.DeleteAsync(Url(space, items[1]))).ExpectAsync(HttpStatusCode.NoContent);

        foreach (var item in items.EnumerateArray()) await (await owner.Http.GetAsync(item.Text("photoUrl"))).ExpectAsync(HttpStatusCode.NotFound);
        var left = Assert.Single((await InboxAsync(owner, space)).GetProperty("items").EnumerateArray());
        Assert.Equal((items[0].Id(), JsonValueKind.Null), (left.Id(), left.GetProperty("photoUrl").ValueKind));
    }

    [Fact]
    public async Task US7_People_cannot_reach_testimonials_of_others()
    {
        var (alice, bilal) = (await factory.RegisterAsync(), await factory.RegisterAsync());
        var (space, own) = (await alice.CreateSpaceAsync(), await bilal.CreateSpaceAsync());
        await alice.Http.SubmitOkAsync(space);
        var testimonial = (await InboxAsync(alice, space)).GetProperty("items")[0];

        await (await bilal.Http.GetAsync($"/api/spaces/{space.Id()}/testimonials")).ExpectAsync(HttpStatusCode.NotFound);
        foreach (var url in new[] { Url(space, testimonial), Url(own, testimonial) }) // Also through a space of their own.
        {
            await (await bilal.Http.PatchAsJsonAsync(url, new { isHidden = true })).ExpectAsync(HttpStatusCode.NotFound);
            await (await bilal.Http.PutAsJsonAsync(url, new { text = "x", rating = 1, customerName = "x" })).ExpectAsync(HttpStatusCode.NotFound);
            await (await bilal.Http.DeleteAsync(url)).ExpectAsync(HttpStatusCode.NotFound);
            await (await bilal.Http.DeleteAsync($"{url}/photo")).ExpectAsync(HttpStatusCode.NotFound);
        }
    }

    [Fact]
    public async Task NFR3_The_inbox_is_quick_with_1000_testimonials()
    {
        var owner = await factory.RegisterAsync();
        var space = await owner.CreateSpaceAsync();
        await factory.AddTestimonialsAsync(space.Id(), 1000);
        await InboxAsync(owner, space); // Warm-up.

        var watch = Stopwatch.StartNew();
        var inbox = await InboxAsync(owner, space, "?skip=980");
        Assert.True(watch.ElapsedMilliseconds < 500, $"Took {watch.ElapsedMilliseconds} ms");
        Assert.Equal((20, 1000), (inbox.GetProperty("items").GetArrayLength(), inbox.GetProperty("total").GetInt32()));
    }
}
