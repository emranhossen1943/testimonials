namespace Testimonials.Api.Infrastructure;

public static class WebAddress
{
    public const string Message = "Enter a full address that starts with https://.";

    /// <summary>Only http and https. Anything else, such as javascript:, would run when someone clicks the link.</summary>
    public static bool IsValid(string url) =>
        Uri.TryCreate(url, UriKind.Absolute, out var uri) && (uri.Scheme == Uri.UriSchemeHttps || uri.Scheme == Uri.UriSchemeHttp);
}
