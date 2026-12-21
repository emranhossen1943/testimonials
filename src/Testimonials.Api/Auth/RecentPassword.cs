using System.Globalization;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Testimonials.Api.Data;
using Testimonials.Api.Infrastructure;

namespace Testimonials.Api.Auth;

/// <summary>Remembers in the auth cookie when the person last confirmed their password.</summary>
public class RecentPassword(SignInManager<AppUser> signIn, TimeProvider time)
{
    public static readonly TimeSpan ValidFor = TimeSpan.FromMinutes(15);
    private const string ClaimType = "password_confirmed_at";

    public bool IsConfirmed(ClaimsPrincipal user) =>
        long.TryParse(user.FindFirstValue(ClaimType), CultureInfo.InvariantCulture, out var confirmedAt)
        && time.GetUtcNow() - DateTimeOffset.FromUnixTimeSeconds(confirmedAt) < ValidFor;

    public Task ConfirmAsync(AppUser user) =>
        IssueCookieAsync(user, time.GetUtcNow().ToUnixTimeSeconds().ToString(CultureInfo.InvariantCulture));

    /// <summary>Issues a new cookie after a security change, which would otherwise sign the person out.</summary>
    public Task RefreshAsync(AppUser user) => IssueCookieAsync(user, signIn.Context.User.FindFirstValue(ClaimType));

    private async Task IssueCookieAsync(AppUser user, string? confirmedAt)
    {
        var current = await signIn.Context.AuthenticateAsync(IdentityConstants.ApplicationScheme);
        await signIn.SignInWithClaimsAsync(user, current.Properties, confirmedAt is null ? [] : [new Claim(ClaimType, confirmedAt)]);
    }
}

/// <summary>Refuses the action unless the password was confirmed in the last 15 minutes.</summary>
[AttributeUsage(AttributeTargets.Method)]
public class RequireRecentPasswordAttribute : Attribute, IAsyncActionFilter
{
    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var recent = context.HttpContext.RequestServices.GetRequiredService<RecentPassword>();
        if (recent.IsConfirmed(context.HttpContext.User)) await next();
        else context.Result = ((ControllerBase)context.Controller).Fail(
            StatusCodes.Status403Forbidden, "password_confirmation_required", "Confirm your password to continue.");
    }
}
