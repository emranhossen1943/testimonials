using System.Buffers.Binary;
using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;

namespace Testimonials.Api.Tests.Support;

/// <summary>A registered, confirmed person with their own cookies.</summary>
public record TestUser(HttpClient Http, string Email)
{
    public const string Password = "correct-horse-7";

    public Task<HttpResponseMessage> LoginAsync(string password = Password) =>
        Http.PostAsJsonAsync("/api/auth/login", new { Email, password });

    public Task<HttpResponseMessage> ConfirmPasswordAsync() =>
        Http.PostAsJsonAsync("/api/account/confirm-password", new { Password });
}

public static class TestExtensions
{
    public static string NewEmail() => $"{Guid.NewGuid():N}@example.test";

    public static async Task<TestUser> RegisterAsync(this ApiFactory factory, bool confirm = true, bool signIn = true)
    {
        var user = new TestUser(factory.CreateClient(), NewEmail());
        await (await user.Http.PostAsJsonAsync("/api/auth/register", new { user.Email, TestUser.Password })).ExpectAsync(HttpStatusCode.NoContent);
        if (!confirm) return user;

        await (await user.Http.PostAsJsonAsync("/api/auth/confirm-email", factory.ConfirmationOf(user))).ExpectAsync(HttpStatusCode.NoContent);
        if (!signIn) await user.Http.PostAsync("/api/auth/logout", null); // Confirming also signs in.
        return user;
    }

    /// <summary>What the confirmation page sends: the code from the emailed link and the password.</summary>
    public static Dictionary<string, string> ConfirmationOf(this ApiFactory factory, TestUser user, string password = TestUser.Password) =>
        new(factory.Mailbox.LatestLink(user.Email)) { ["password"] = password };

    /// <summary>Checks the status and returns the body, which the failure message includes.</summary>
    public static async Task<string> ExpectAsync(this HttpResponseMessage response, HttpStatusCode status)
    {
        var body = await response.Content.ReadAsStringAsync();
        Assert.True(response.StatusCode == status, $"Expected {(int)status} but got {(int)response.StatusCode}: {body}");
        return body;
    }

    public static async Task<JsonElement> ExpectJsonAsync(this HttpResponseMessage response, HttpStatusCode status = HttpStatusCode.OK) =>
        JsonDocument.Parse(await response.ExpectAsync(status)).RootElement;

    /// <summary>Checks the status and the machine-readable error code.</summary>
    public static async Task ExpectCodeAsync(this HttpResponseMessage response, HttpStatusCode status, string code) =>
        Assert.Equal(code, (await response.ExpectJsonAsync(status)).GetProperty("code").GetString());

    /// <summary>The code an authenticator app shows for this key now (RFC 6238).</summary>
    public static string AuthenticatorCode(string base32Key)
    {
        var bits = string.Concat(base32Key.Select(c => Convert.ToString("ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".IndexOf(c), 2).PadLeft(5, '0')));
        var key = Enumerable.Range(0, bits.Length / 8).Select(i => Convert.ToByte(bits.Substring(i * 8, 8), 2)).ToArray();
        var step = new byte[8];
        BinaryPrimitives.WriteInt64BigEndian(step, DateTimeOffset.UtcNow.ToUnixTimeSeconds() / 30);
#pragma warning disable CA5350 // Authenticator apps use SHA-1.
        var hash = HMACSHA1.HashData(key, step);
#pragma warning restore CA5350
        var number = BinaryPrimitives.ReadInt32BigEndian(hash.AsSpan(hash[^1] & 0xF)) & int.MaxValue;
        return (number % 1_000_000).ToString("D6");
    }
}
