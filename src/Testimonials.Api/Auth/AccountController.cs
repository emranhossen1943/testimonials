using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.WebUtilities;
using Testimonials.Api.Data;
using Testimonials.Api.Infrastructure;

namespace Testimonials.Api.Auth;

public record PasskeyDto(string Id, string Name, DateTimeOffset CreatedAt);
public record AccountDto(string Email, bool TwoFactorEnabled, int RecoveryCodesLeft, IReadOnlyList<PasskeyDto> Passkeys);
public record TwoFactorSetupDto(string Key, string Uri);
public record RecoveryCodesDto(IEnumerable<string> Codes);
public record PasswordRequest([Required, MaxLength(128)] string Password);
public record CodeRequest([Required, MaxLength(32)] string Code);
public record AddPasskeyRequest([Required, MaxLength(60)] string Name, JsonElement Credential);

/// <summary>Security settings of the signed-in user.</summary>
[ApiController]
[Route("api/account")]
public class AccountController(
    UserManager<AppUser> users, SignInManager<AppUser> signIn, RecentPassword recentPassword, AccountEmails emails) : ControllerBase
{
    private const int RecoveryCodeCount = 8;

    [HttpGet]
    public async Task<AccountDto> Get()
    {
        var user = await CurrentUserAsync();
        var passkeys = await users.GetPasskeysAsync(user);
        return new AccountDto(user.Email!, user.TwoFactorEnabled, await users.CountRecoveryCodesAsync(user),
            [.. passkeys.Select(p => new PasskeyDto(WebEncoders.Base64UrlEncode(p.CredentialId), p.Name ?? "Passkey", p.CreatedAt))]);
    }

    [HttpPost("confirm-password")]
    public async Task<IActionResult> ConfirmPassword(PasswordRequest request)
    {
        var user = await CurrentUserAsync();
        var result = await signIn.CheckPasswordSignInAsync(user, request.Password, lockoutOnFailure: true);
        if (result.IsLockedOut) return this.Invalid("password", "Too many attempts. Try again in a few minutes.");
        if (!result.Succeeded) return this.Invalid("password", "That password isn't right.");

        await recentPassword.ConfirmAsync(user);
        return NoContent();
    }

    [HttpPost("2fa/setup")]
    public async Task<ActionResult<TwoFactorSetupDto>> SetUpTwoFactor()
    {
        var user = await CurrentUserAsync();
        if (user.TwoFactorEnabled) return AlreadyOn();

        await users.ResetAuthenticatorKeyAsync(user);
        await recentPassword.RefreshAsync(user);
        var key = (await users.GetAuthenticatorKeyAsync(user))!;
        return new TwoFactorSetupDto(key,
            $"otpauth://totp/Testimonials:{Uri.EscapeDataString(user.Email!)}?secret={key}&issuer=Testimonials&digits=6");
    }

    [HttpPost("2fa/enable")]
    public async Task<ActionResult<RecoveryCodesDto>> EnableTwoFactor(CodeRequest request)
    {
        var user = await CurrentUserAsync();
        if (user.TwoFactorEnabled) return AlreadyOn();

        var code = request.Code.Replace(" ", "");
        if (!await users.VerifyTwoFactorTokenAsync(user, users.Options.Tokens.AuthenticatorTokenProvider, code))
            return this.Invalid("code", "That code isn't valid. Check the time on your phone and try the next code.");

        await users.SetTwoFactorEnabledAsync(user, true);
        return await NewRecoveryCodesAsync(user);
    }

    [HttpPost("2fa/recovery-codes")]
    [RequireRecentPassword]
    public async Task<ActionResult<RecoveryCodesDto>> ReplaceRecoveryCodes()
    {
        var user = await CurrentUserAsync();
        if (!user.TwoFactorEnabled) return this.Fail(StatusCodes.Status409Conflict, "2fa_off", "Turn on two-factor authentication first.");
        return await NewRecoveryCodesAsync(user);
    }

    [HttpPost("2fa/disable")]
    [RequireRecentPassword]
    public async Task<IActionResult> DisableTwoFactor()
    {
        var user = await CurrentUserAsync();
        await users.SetTwoFactorEnabledAsync(user, false);
        await users.ResetAuthenticatorKeyAsync(user);
        await recentPassword.RefreshAsync(user);
        return NoContent();
    }

    [HttpPost("passkeys/options")]
    [RequireRecentPassword]
    public async Task<ContentResult> PasskeyOptions()
    {
        var user = await CurrentUserAsync();
        var options = await signIn.MakePasskeyCreationOptionsAsync(new PasskeyUserEntity
        {
            Id = user.Id, Name = user.Email!, DisplayName = user.Email!,
        });
        return Content(options, "application/json");
    }

    [HttpPost("passkeys")]
    [RequireRecentPassword]
    public async Task<IActionResult> AddPasskey(AddPasskeyRequest request)
    {
        var user = await CurrentUserAsync();
        var attestation = await signIn.PerformPasskeyAttestationAsync(request.Credential.GetRawText());
        if (!attestation.Succeeded || attestation.UserEntity.Id != user.Id)
            return this.Fail(StatusCodes.Status400BadRequest, "invalid_passkey", "The passkey couldn't be added. Try again.");

        attestation.Passkey.Name = request.Name.Trim();
        var added = await users.AddOrUpdatePasskeyAsync(user, attestation.Passkey);
        if (!added.Succeeded) return this.Invalid("name", added);
        await recentPassword.RefreshAsync(user);
        return NoContent();
    }

    [HttpDelete("passkeys/{id}")]
    [RequireRecentPassword]
    public async Task<IActionResult> RemovePasskey(string id)
    {
        byte[] credentialId;
        try { credentialId = WebEncoders.Base64UrlDecode(id); }
        catch (FormatException) { return NotFound(); }

        var user = await CurrentUserAsync();
        if (await users.GetPasskeyAsync(user, credentialId) is null) return NotFound();
        await users.RemovePasskeyAsync(user, credentialId);
        await recentPassword.RefreshAsync(user);
        return NoContent();
    }

    [HttpPost("password")]
    [RequireRecentPassword]
    public async Task<IActionResult> ChangePassword(PasswordRequest request)
    {
        // The current password was just confirmed, so only the new one is needed.
        var user = await CurrentUserAsync();
        var result = await users.ResetPasswordAsync(user, await users.GeneratePasswordResetTokenAsync(user), request.Password);
        if (!result.Succeeded) return this.Invalid("password", result);
        await recentPassword.RefreshAsync(user);
        return NoContent();
    }

    [HttpPost("email")]
    [RequireRecentPassword]
    [EnableRateLimiting(RateLimits.Emails)]
    public async Task<IActionResult> ChangeEmail(EmailRequest request)
    {
        // The change happens when the link sent to the new address is opened.
        await emails.SendEmailChangeAsync(await CurrentUserAsync(), request.Email);
        return NoContent();
    }

    private async Task<AppUser> CurrentUserAsync() =>
        await users.GetUserAsync(User) ?? throw new InvalidOperationException("The signed-in user no longer exists.");

    private async Task<RecoveryCodesDto> NewRecoveryCodesAsync(AppUser user)
    {
        var codes = await users.GenerateNewTwoFactorRecoveryCodesAsync(user, RecoveryCodeCount);
        await recentPassword.RefreshAsync(user);
        return new RecoveryCodesDto(codes!);
    }

    private ObjectResult AlreadyOn() =>
        this.Fail(StatusCodes.Status409Conflict, "2fa_on", "Two-factor authentication is already on.");
}
