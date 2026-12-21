using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Testimonials.Api.Tests.Support;

namespace Testimonials.Api.Tests;

[Collection(ApiCollection.Name)]
public class ErrorFormatTests(ApiFactory factory)
{
    [Fact]
    public async Task F2_Unknown_route_returns_a_404_problem()
    {
        var body = await GetProblemAsync("/api/does-not-exist", HttpStatusCode.NotFound);

        Assert.Contains("\"title\"", body);
    }

    [Fact]
    public async Task F3_Unexpected_failure_returns_a_500_problem_without_internal_details()
    {
        var body = await GetProblemAsync("/api/test-only/throw", HttpStatusCode.InternalServerError);

        Assert.Contains("\"title\"", body);
        Assert.DoesNotContain(ThrowingController.Secret, body);
        Assert.DoesNotContain(nameof(InvalidOperationException), body);
        Assert.DoesNotContain(nameof(ThrowingController), body);
    }

    private async Task<string> GetProblemAsync(string url, HttpStatusCode expected)
    {
        var ct = TestContext.Current.CancellationToken;
        using var client = factory.CreateClient();

        using var response = await client.GetAsync(url, ct);
        var body = await response.Content.ReadAsStringAsync(ct);

        Assert.Equal(expected, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        using var problem = JsonDocument.Parse(body);
        Assert.Equal((int)expected, problem.RootElement.GetProperty("status").GetInt32());
        return body;
    }
}

[ApiController]
[AllowAnonymous]
[Route("api/test-only/throw")]
public class ThrowingController : ControllerBase
{
    public const string Secret = "secret-connection-detail";

    [HttpGet]
    public IActionResult Get() => throw new InvalidOperationException(Secret);
}
