using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Testimonials.Api.Data;
using Testimonials.Api.Tests.Support;

namespace Testimonials.Api.Tests;

[Collection(ApiCollection.Name)]
public class DemoDataTests(ApiFactory factory)
{
    [Fact]
    public async Task Demo_data_can_be_added_once_and_signed_in_to()
    {
        for (var i = 0; i < 2; i++)
        {
            await using var scope = factory.Services.CreateAsyncScope();
            await DemoData.SeedAsync(scope.ServiceProvider);
        }
        Assert.Equal(1, await factory.WithDbAsync(db => db.Users.CountAsync(u => u.Email == "bilal@pixelforge.example")));

        var bilal = new TestUser(factory.CreateClient(), "bilal@pixelforge.example");
        await (await bilal.LoginAsync(DemoData.Password)).ExpectAsync(System.Net.HttpStatusCode.OK);
        var plan = await (await bilal.Http.GetAsync("/api/plan")).ExpectJsonAsync();
        Assert.Equal(("Pro", 2), (plan.Text("name"), plan.GetProperty("spacesUsed").GetInt32()));
    }
}
