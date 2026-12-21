namespace Testimonials.Api.Infrastructure;

public static class ClientHosting
{
    /// <summary>
    /// Serves the built client from the web root: wwwroot, or the folder in ASPNETCORE_WEBROOT.
    /// Other websites may show embeds in a frame, but no other page.
    /// </summary>
    public static void UseBuiltClient(this WebApplication app)
    {
        app.Use((context, next) =>
        {
            if (!context.Request.Path.StartsWithSegments("/embed"))
            {
                // On start, because the error handler clears headers that were set earlier.
                context.Response.OnStarting(() =>
                {
                    context.Response.Headers.ContentSecurityPolicy = "frame-ancestors 'none'";
                    return Task.CompletedTask;
                });
            }
            return next(context);
        });

        var files = new StaticFileOptions
        {
            // Names in /assets change with their contents. Everything else is checked for updates on every use.
            OnPrepareResponse = file => file.Context.Response.Headers.CacheControl =
                file.Context.Request.Path.StartsWithSegments("/assets") ? "public, max-age=31536000, immutable" : "no-cache",
        };
        app.UseDefaultFiles(); // "/" is index.html.
        app.UseStaticFiles(files);

        // The client's own routes all load index.html. Unknown API routes and missing files stay a 404.
        app.MapFallbackToFile("{*path:nonfile:regex(^(?!api(/|$)))}", "index.html", files);
    }
}
