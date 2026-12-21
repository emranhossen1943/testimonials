namespace Testimonials.Api.Infrastructure;

public class AppOptions
{
    /// <summary>Public address of the app, used for links in emails and for passkeys. No trailing slash.</summary>
    public string BaseUrl { get; set; } = "http://localhost:5173";
}
