using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Options;
using Testimonials.Api.Data;
using Testimonials.Api.Email;
using Testimonials.Api.Infrastructure;

namespace Testimonials.Api.Auth;

/// <summary>Writes the account emails. Links always point to the configured app address.</summary>
public class AccountEmails(UserManager<AppUser> users, IEmailSender sender, IOptions<AppOptions> app)
{
    public async Task SendConfirmationAsync(AppUser user)
    {
        var code = await users.GenerateEmailConfirmationTokenAsync(user);
        await SendAsync(user.Email!, "Confirm your email",
            $"Welcome to Testimonials!\n\nConfirm your email to start collecting:\n{Link("confirm-email", user, code)}");
    }

    public async Task SendEmailChangeAsync(AppUser user, string newEmail)
    {
        var code = await users.GenerateChangeEmailTokenAsync(user, newEmail);
        await SendAsync(newEmail, "Confirm your new email",
            $"Confirm this address to use it for your Testimonials account:\n{Link("confirm-email-change", user, code)}&email={Uri.EscapeDataString(newEmail)}");
    }

    public async Task SendPasswordResetAsync(AppUser user)
    {
        var code = await users.GeneratePasswordResetTokenAsync(user);
        await SendAsync(user.Email!, "Reset your password",
            $"Choose a new password here:\n{Link("reset-password", user, code)}\n\nIf you didn't ask for this, ignore this email.");
    }

    public Task SendAlreadyRegisteredAsync(AppUser user) =>
        SendAsync(user.Email!, "You already have an account",
            $"Someone tried to register with this email, but you already have an account.\n\nSign in: {app.Value.BaseUrl}/login\nForgot your password? {app.Value.BaseUrl}/forgot-password");

    /// <summary>Decodes a code from a link. Returns an empty string, which no token matches, if it is malformed.</summary>
    public static string Decode(string code)
    {
        try { return Encoding.UTF8.GetString(WebEncoders.Base64UrlDecode(code)); }
        catch (FormatException) { return ""; }
    }

    private string Link(string page, AppUser user, string code) =>
        $"{app.Value.BaseUrl}/{page}?userId={user.Id}&code={WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(code))}";

    private Task SendAsync(string to, string subject, string body) => sender.SendAsync(new EmailMessage(to, subject, body));
}
