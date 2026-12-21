using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Testimonials.Api.Data;
using Testimonials.Api.Infrastructure;
using SignInResult = Microsoft.AspNetCore.Identity.SignInResult;

namespace Testimonials.Api.Auth;

public record RegisterRequest([Required, EmailAddress, MaxLength(256)] string Email, [Required, MaxLength(128)] string Password);
public record LoginRequest([Required, MaxLength(256)] string Email, [Required, MaxLength(128)] string Password, bool Remember);
public record TwoFactorLoginRequest([Required, MaxLength(32)] string Code, bool IsRecoveryCode, bool Remember);
public record PasskeyLoginRequest(JsonElement Credential);
public record ConfirmEmailRequest([Required] string UserId, [Required] string Code, [Required, MaxLength(128)] string Password);
public record ConfirmEmailChangeRequest([Required] string UserId, [Required] string Code, [Required, EmailAddress, MaxLength(256)] string Email);
public record EmailRequest([Required, EmailAddress, MaxLength(256)] string Email);
public record ResetPasswordRequest([Required] string UserId, [Required] string Code, [Required, MaxLength(128)] string Password);
public record LoginResponse(bool TwoFactorRequired);
public record UserDto(string Email);
public record SessionResponse(UserDto? User);

[ApiController]
[AllowAnonymous]
[Route("api/auth")]
public class AuthController(
    UserManager<AppUser> users, SignInManager<AppUser> signIn, AccountEmails emails, AppDbContext db) : ControllerBase
{
    [HttpPost("register")]
    [EnableRateLimiting(RateLimits.Emails)]
    public async Task<IActionResult> Register(RegisterRequest request)
    {
        var user = new AppUser { UserName = request.Email, Email = request.Email };

        // Checked first, so a weak password gets the same answer whether or not the email is taken.
        foreach (var validator in users.PasswordValidators)
        {
            var valid = await validator.ValidateAsync(users, user, request.Password);
            if (!valid.Succeeded) return this.Invalid("password", valid);
        }

        // The answer never reveals that an email is taken; its owner gets an email instead.
        if (await users.FindByEmailAsync(request.Email) is { } existing)
        {
            if (existing.EmailConfirmed)
            {
                HashForTiming(request.Password);
                await emails.SendAlreadyRegisteredAsync(existing);
            }
            else
            {
                // Nobody has proven this address is theirs yet, so the latest password counts. Older links stop working.
                existing.PasswordHash = users.PasswordHasher.HashPassword(existing, request.Password);
                await users.UpdateSecurityStampAsync(existing);
                await emails.SendConfirmationAsync(existing);
            }
            return NoContent();
        }

        var created = await users.CreateAsync(user, request.Password);
        if (!created.Succeeded) return this.Invalid("email", created);
        await emails.SendConfirmationAsync(user);
        return NoContent();
    }

    /// <summary>
    /// Confirms a new account and signs in. It takes the password as well as the link, because someone else may have
    /// registered this address with a password of their own, hoping its owner opens the link.
    /// </summary>
    [HttpPost("confirm-email")]
    public async Task<IActionResult> ConfirmEmail(ConfirmEmailRequest request)
    {
        var user = await users.FindByIdAsync(request.UserId);
        var code = AccountEmails.Decode(request.Code);
        var options = users.Options.Tokens;
        if (user is null || user.EmailConfirmed
            || !await users.VerifyUserTokenAsync(user, options.EmailConfirmationTokenProvider, UserManager<AppUser>.ConfirmEmailTokenPurpose, code))
            return InvalidLink();
        if (!await users.CheckPasswordAsync(user, request.Password))
            return this.Invalid("password", "This account was registered with another password. Choose a new one under “Forgot your password?”.");

        if (!(await users.ConfirmEmailAsync(user, code)).Succeeded) return InvalidLink();
        await signIn.SignInAsync(user, isPersistent: false);
        return NoContent();
    }

    /// <summary>Finishes a change of email that was started on the account page.</summary>
    [HttpPost("confirm-email-change")]
    public async Task<IActionResult> ConfirmEmailChange(ConfirmEmailChangeRequest request)
    {
        var user = await users.FindByIdAsync(request.UserId);
        if (user is null) return InvalidLink();
        var code = AccountEmails.Decode(request.Code);

        // The user name is the email, so both change or neither does.
        await using var transaction = await db.Database.BeginTransactionAsync();
        if (!(await users.ChangeEmailAsync(user, request.Email, code)).Succeeded) return InvalidLink();
        if (!(await users.SetUserNameAsync(user, request.Email)).Succeeded) return InvalidLink();
        await transaction.CommitAsync();
        return NoContent();
    }

    [HttpPost("resend-confirmation")]
    [EnableRateLimiting(RateLimits.Emails)]
    public async Task<IActionResult> ResendConfirmation(EmailRequest request)
    {
        if (await users.FindByEmailAsync(request.Email) is { EmailConfirmed: false } user) await emails.SendConfirmationAsync(user);
        return NoContent();
    }

    [HttpPost("forgot-password")]
    [EnableRateLimiting(RateLimits.Emails)]
    public async Task<IActionResult> ForgotPassword(EmailRequest request)
    {
        if (await users.FindByEmailAsync(request.Email) is { } user) await emails.SendPasswordResetAsync(user);
        return NoContent();
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest request)
    {
        var user = await users.FindByIdAsync(request.UserId);
        if (user is null) return InvalidLink();

        var result = await users.ResetPasswordAsync(user, AccountEmails.Decode(request.Code), request.Password);
        if (result.Errors.Any(e => e.Code == nameof(IdentityErrorDescriber.InvalidToken))) return InvalidLink();
        if (!result.Succeeded) return this.Invalid("password", result);

        // The link proves the address is theirs, so this also finishes a registration.
        user.EmailConfirmed = true;
        await users.SetLockoutEndDateAsync(user, null); // Saves both.
        return NoContent();
    }

    [HttpPost("login")]
    public async Task<ActionResult<LoginResponse>> Login(LoginRequest request)
    {
        var user = await users.FindByEmailAsync(request.Email);
        if (user is null)
        {
            HashForTiming(request.Password);
            return WrongCredentials();
        }

        var password = await signIn.PasswordSignInAsync(user, request.Password, request.Remember, lockoutOnFailure: true);
        if (password.IsNotAllowed)
        {
            // Identity stops at the unconfirmed email before looking at the password. Only say so if the password is right.
            if (await users.CheckPasswordAsync(user, request.Password))
                return this.Fail(StatusCodes.Status403Forbidden, "email_not_confirmed", "Confirm your email before signing in.");
            return WrongCredentials();
        }
        if (password.RequiresTwoFactor) return new LoginResponse(TwoFactorRequired: true);
        return password.Succeeded ? new LoginResponse(TwoFactorRequired: false) : WrongCredentials();
    }

    [HttpPost("login/2fa")]
    public async Task<IActionResult> LoginTwoFactor(TwoFactorLoginRequest request)
    {
        if (await signIn.GetTwoFactorAuthenticationUserAsync() is null)
            return this.Fail(StatusCodes.Status401Unauthorized, "sign_in_expired", "Your sign-in timed out. Start again.");

        var code = request.Code.Replace(" ", "");
        SignInResult result = request.IsRecoveryCode
            ? await signIn.TwoFactorRecoveryCodeSignInAsync(code)
            : await signIn.TwoFactorAuthenticatorSignInAsync(code.Replace("-", ""), request.Remember, rememberClient: false);

        if (result.IsLockedOut)
            return this.Fail(StatusCodes.Status401Unauthorized, "locked_out", "Too many attempts. Try again in a few minutes.");
        return result.Succeeded ? NoContent() : this.Invalid("code", "That code isn't valid. Check it and try again.");
    }

    [HttpPost("login/passkey/options")]
    public async Task<ContentResult> PasskeyLoginOptions() =>
        Content(await signIn.MakePasskeyRequestOptionsAsync(null), "application/json");

    [HttpPost("login/passkey")]
    public async Task<IActionResult> LoginWithPasskey(PasskeyLoginRequest request)
    {
        var result = await signIn.PasskeySignInAsync(request.Credential.GetRawText());
        return result.Succeeded
            ? NoContent()
            : this.Fail(StatusCodes.Status401Unauthorized, "invalid_passkey", "That passkey didn't work. Try again or use your password.");
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await signIn.SignOutAsync();
        return NoContent();
    }

    [HttpGet("me")]
    public async Task<SessionResponse> Me() =>
        new(await users.GetUserAsync(User) is { } user ? new UserDto(user.Email!) : null);

    /// <summary>Takes as long as checking a password, so a quick answer doesn't reveal that there is no account.</summary>
    private void HashForTiming(string password) => users.PasswordHasher.HashPassword(new AppUser(), password);

    // Also used for locked accounts, so a lockout doesn't reveal that the account exists.
    private ObjectResult WrongCredentials() => this.Fail(StatusCodes.Status401Unauthorized, "invalid_credentials",
        "That email and password don't match. After several wrong attempts, sign-in is blocked for a few minutes.");

    private ObjectResult InvalidLink() =>
        this.Fail(StatusCodes.Status400BadRequest, "invalid_link", "This link has expired or was already used. Ask for a new one.");
}
