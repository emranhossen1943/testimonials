using System.Net;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Testimonials.Api.Tests.Support;

namespace Testimonials.Api.Tests;

/// <summary>Outside development the API also serves the built client. These tests use a tiny stand-in for it.</summary>
[Collection(ApiCollection.Name)]
public sealed class ClientHostingTests : IAsyncLifetime
{
    private readonly string _folder = Directory.CreateTempSubdirectory("testimonials-client-").FullName;
    private readonly WebApplicationFactory<Program> _app;
    private readonly HttpClient _http;

    public ClientHostingTests(ApiFactory factory)
    {
        Directory.CreateDirectory(Path.Combine(_folder, "assets"));
        File.WriteAllText(Path.Combine(_folder, "index.html"), "<title>App</title>");
        File.WriteAllText(Path.Combine(_folder, "embed.js"), "// loader");
        File.WriteAllText(Path.Combine(_folder, "assets", "main-1a2b.js"), "// app");
        _app = factory.WithWebHostBuilder(builder => builder.UseWebRoot(_folder));
        _http = _app.CreateClient();
    }

    public ValueTask InitializeAsync() => ValueTask.CompletedTask;

    public async ValueTask DisposeAsync()
    {
        await _app.DisposeAsync();
        Directory.Delete(_folder, recursive: true);
    }

    private static string? FramePolicy(HttpResponseMessage response) =>
        response.Headers.TryGetValues("Content-Security-Policy", out var values) ? string.Join(", ", values) : null;

    [Theory]
    [InlineData("/")]
    [InlineData("/dashboard")]
    [InlineData("/s/wedding-cakes")]
    [InlineData("/apiary")]
    public async Task Pages_load_the_client_and_cannot_be_framed(string url)
    {
        var response = await _http.GetAsync(url);
        Assert.Contains("<title>App</title>", await response.ExpectAsync(HttpStatusCode.OK));
        Assert.Equal("frame-ancestors 'none'", FramePolicy(response));
        Assert.True(response.Headers.CacheControl?.NoCache);
    }

    [Fact]
    public async Task US9_Any_website_may_frame_an_embed()
    {
        var response = await _http.GetAsync($"/embed/{Guid.NewGuid()}");
        Assert.Contains("<title>App</title>", await response.ExpectAsync(HttpStatusCode.OK));
        Assert.Null(FramePolicy(response));
        Assert.False(response.Headers.Contains("X-Frame-Options"));
    }

    [Theory]
    [InlineData("/embed.js", "no-cache")]
    [InlineData("/assets/main-1a2b.js", "public, max-age=31536000, immutable")]
    public async Task Files_are_served_with_the_right_caching(string url, string caching)
    {
        var response = await _http.GetAsync(url);
        await response.ExpectAsync(HttpStatusCode.OK);
        Assert.Equal(caching, string.Join(", ", response.Headers.GetValues("Cache-Control")));
        Assert.Equal("frame-ancestors 'none'", FramePolicy(response));
    }

    [Theory]
    [InlineData("/api/does-not-exist", HttpStatusCode.NotFound)]
    [InlineData("/api", HttpStatusCode.NotFound)]
    [InlineData("/API/does-not-exist", HttpStatusCode.NotFound)]
    [InlineData("/assets/old-9z.js", HttpStatusCode.NotFound)]
    [InlineData("/api/test-only/throw", HttpStatusCode.InternalServerError)]
    public async Task Api_errors_and_missing_files_never_turn_into_the_client(string url, HttpStatusCode status)
    {
        var response = await _http.GetAsync(url);
        Assert.DoesNotContain("<title>App</title>", await response.ExpectAsync(status));
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        Assert.Equal("frame-ancestors 'none'", FramePolicy(response));
    }
}
