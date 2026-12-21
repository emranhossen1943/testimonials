using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using Testimonials.Api.Data;
using Testimonials.Api.Infrastructure;

namespace Testimonials.Api.Auth;

public static class AuthSetup
{
    public static void AddAppAuth(this WebApplicationBuilder builder)
    {
        builder.Services
            .AddIdentity<AppUser, IdentityRole>(options =>
            {
                options.Stores.SchemaVersion = IdentitySchemaVersions.Version3; // Adds passkeys.
                options.SignIn.RequireConfirmedEmail = true;
                options.User.RequireUniqueEmail = true;
                options.User.AllowedUserNameCharacters = ""; // Any: the user name is the email, such as o'brien@example.com.
                options.Password.RequiredLength = 8;
                options.Password.RequireNonAlphanumeric = false;
                options.Password.RequireUppercase = false;
            })
            .AddEntityFrameworkStores<AppDbContext>()
            .AddDefaultTokenProviders();

        var secure = builder.Environment.IsDevelopment() ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
        builder.Services.ConfigureAll<CookieAuthenticationOptions>(options =>
        {
            options.Cookie.HttpOnly = true;
            options.Cookie.SameSite = SameSiteMode.Strict;
            options.Cookie.SecurePolicy = secure;
            // An API answers with a status code, not with a redirect to a sign-in page.
            options.Events.OnRedirectToLogin = context => SetStatus(context, StatusCodes.Status401Unauthorized);
            options.Events.OnRedirectToAccessDenied = context => SetStatus(context, StatusCodes.Status403Forbidden);
        });

        builder.Services.AddOptions<IdentityPasskeyOptions>().Configure<IOptions<AppOptions>>((options, app) =>
        {
            options.ServerDomain = new Uri(app.Value.BaseUrl).Host;
            options.ResidentKeyRequirement = "required"; // Lets people sign in without typing their email.
            options.UserVerificationRequirement = "required"; // A PIN or biometric, so a passkey is two factors.
            options.ValidateOrigin = context =>
                ValueTask.FromResult(!context.CrossOrigin && context.Origin == app.Value.BaseUrl);
        });

        builder.Services.AddSingleton(TimeProvider.System);
        builder.Services.AddScoped<AccountEmails>();
        builder.Services.AddScoped<RecentPassword>();
    }

    private static Task SetStatus(RedirectContext<CookieAuthenticationOptions> context, int status)
    {
        context.Response.StatusCode = status;
        return Task.CompletedTask;
    }
}
