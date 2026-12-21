using System.Net;
using System.Text.Json;
using Testimonials.Api.Tests.Support;

namespace Testimonials.Api.Tests;

[Collection(ApiCollection.Name)]
public class HealthTests(ApiFactory factory)
{
    [Fact]
    public async Task F1_Health_is_ok_for_anonymous_clients()
    {
        var ct = TestContext.Current.CancellationToken;
        using var client = factory.CreateClient();

        using var response = await client.GetAsync("/api/health", ct);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync(ct));
        Assert.Equal("ok", body.RootElement.GetProperty("status").GetString());
    }
}
