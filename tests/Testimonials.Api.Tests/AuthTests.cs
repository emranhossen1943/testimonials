using System.Net;
using System.Net.Http.Json;
using Testimonials.Api.Tests.Support;
using static Testimonials.Api.Tests.Support.TestExtensions;

namespace Testimonials.Api.Tests;

[Collection(ApiCollection.Name)]
public class AuthTests(ApiFactory factory)
{
    [Fact]
    public async Task US1_Registering_sends_a_link_and_sign_in_waits_for_it()
    {
        var user = await factory.RegisterAsync(confirm: false);
        Assert.Contains("confirm-email", Assert.Single(factory.Mailbox.To(user.Email)).Body);

        await (await user.LoginAsync()).ExpectCodeAsync(HttpStatusCode.Forbidden, "email_not_confirmed");
        await (await user.LoginAsync("wrong-password-1")).ExpectCodeAsync(HttpStatusCode.Unauthorized, "invalid_credentials");

        await user.Http.PostAsJsonAsync("/api/auth/resend-confirmation", new { user.Email });
        Assert.Equal(2, factory.Mailbox.To(user.Email).Count);

        await (await user.Http.PostAsJsonAsync("/api/auth/confirm-email", factory.ConfirmationOf(user))).ExpectAsync(HttpStatusCode.NoContent);
        await (await user.Http.PostAsJsonAsync("/api/auth/confirm-email", factory.ConfirmationOf(user))).ExpectCodeAsync(HttpStatusCode.BadRequest, "invalid_link");
        var me = await (await user.Http.GetAsync("/api/auth/me")).ExpectJsonAsync();
        Assert.Equal(user.Email, me.GetProperty("user").GetProperty("email").GetString());
    }

    [Fact]
    public async Task US1_Nobody_can_prepare_an_account_for_someone_elses_email()
    {
        // The attacker registers before the owner of the address does, and again after.
        var owner = new TestUser(factory.CreateClient(), NewEmail());
        const string attackersPassword = "attackers-choice-1";
        Task RegisterAsync(string password) => owner.Http.PostAsJsonAsync("/api/auth/register", new { owner.Email, password });
        await RegisterAsync(attackersPassword);
        await RegisterAsync(TestUser.Password);
        await RegisterAsync(attackersPassword);

        // The owner opens the latest link. Their password isn't the attacker's, so nothing is confirmed.
        await (await owner.Http.PostAsJsonAsync("/api/auth/confirm-email", factory.ConfirmationOf(owner))).ExpectAsync(HttpStatusCode.BadRequest);
        await (await owner.LoginAsync(attackersPassword)).ExpectCodeAsync(HttpStatusCode.Forbidden, "email_not_confirmed");

        // A reset link, which only the owner receives, settles it.
        await owner.Http.PostAsJsonAsync("/api/auth/forgot-password", new { owner.Email });
        await (await owner.Http.PostAsJsonAsync("/api/auth/reset-password", factory.ConfirmationOf(owner))).ExpectAsync(HttpStatusCode.NoContent);
        await (await owner.LoginAsync(attackersPassword)).ExpectAsync(HttpStatusCode.Unauthorized);
        await (await owner.LoginAsync()).ExpectAsync(HttpStatusCode.OK);
    }

    [Fact]
    public async Task US1_Registering_twice_keeps_the_latest_password()
    {
        var user = new TestUser(factory.CreateClient(), $"o'brien-{Guid.NewGuid():N}@example.test");
        await user.Http.PostAsJsonAsync("/api/auth/register", new { user.Email, password = "first-try-1" });
        await (await user.Http.PostAsJsonAsync("/api/auth/register", new { user.Email, TestUser.Password })).ExpectAsync(HttpStatusCode.NoContent);
        await (await user.Http.PostAsJsonAsync("/api/auth/confirm-email", factory.ConfirmationOf(user))).ExpectAsync(HttpStatusCode.NoContent);
        await (await user.LoginAsync()).ExpectAsync(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Answers_do_not_reveal_whether_an_email_is_registered()
    {
        var user = await factory.RegisterAsync(signIn: false);
        using var anonymous = factory.CreateClient();

        foreach (var email in new[] { user.Email, NewEmail() })
        {
            await (await anonymous.PostAsJsonAsync("/api/auth/register", new { email, TestUser.Password })).ExpectAsync(HttpStatusCode.NoContent);
            await (await anonymous.PostAsJsonAsync("/api/auth/register", new { email, password = "short" })).ExpectAsync(HttpStatusCode.BadRequest);
            await (await anonymous.PostAsJsonAsync("/api/auth/forgot-password", new { email })).ExpectAsync(HttpStatusCode.NoContent);
            await (await anonymous.PostAsJsonAsync("/api/auth/login", new { email, password = "wrong-password-1" }))
                .ExpectCodeAsync(HttpStatusCode.Unauthorized, "invalid_credentials");
        }

        Assert.Contains(factory.Mailbox.To(user.Email), m => m.Subject == "You already have an account");
        await (await user.LoginAsync()).ExpectAsync(HttpStatusCode.OK); // Registering again didn't change the password.
    }

    [Fact]
    public async Task Repeated_wrong_passwords_block_sign_in()
    {
        var user = await factory.RegisterAsync(signIn: false);
        for (var i = 0; i < 5; i++) await user.LoginAsync("wrong-password-1");
        await (await user.LoginAsync()).ExpectCodeAsync(HttpStatusCode.Unauthorized, "invalid_credentials");
    }

    [Fact]
    public async Task US3_A_reset_link_sets_a_new_password_once()
    {
        var user = await factory.RegisterAsync(signIn: false);
        await user.Http.PostAsJsonAsync("/api/auth/forgot-password", new { user.Email });
        var link = factory.Mailbox.LatestLink(user.Email);
        link["password"] = "a-brand-new-one-1";

        await (await user.Http.PostAsJsonAsync("/api/auth/reset-password", link)).ExpectAsync(HttpStatusCode.NoContent);
        await (await user.Http.PostAsJsonAsync("/api/auth/reset-password", link)).ExpectCodeAsync(HttpStatusCode.BadRequest, "invalid_link");
        await (await user.LoginAsync()).ExpectAsync(HttpStatusCode.Unauthorized);
        await (await user.LoginAsync("a-brand-new-one-1")).ExpectAsync(HttpStatusCode.OK);
    }

    [Fact]
    public async Task US2_Two_factor_needs_a_code_and_recovery_codes_work_once()
    {
        var user = await factory.RegisterAsync();
        var key = (await (await user.Http.PostAsync("/api/account/2fa/setup", null)).ExpectJsonAsync()).GetProperty("key").GetString()!;
        await (await user.Http.PostAsJsonAsync("/api/account/2fa/enable", new { code = "000000" })).ExpectAsync(HttpStatusCode.BadRequest);
        var enabled = await (await user.Http.PostAsJsonAsync("/api/account/2fa/enable", new { code = AuthenticatorCode(key) })).ExpectJsonAsync();
        var recovery = enabled.GetProperty("codes")[0].GetString()!;
        Assert.Equal(8, enabled.GetProperty("codes").GetArrayLength());

        async Task<HttpResponseMessage> SignInWithAsync(string code, bool isRecoveryCode)
        {
            await user.Http.PostAsync("/api/auth/logout", null);
            var login = await (await user.LoginAsync()).ExpectJsonAsync();
            Assert.True(login.GetProperty("twoFactorRequired").GetBoolean());
            await (await user.Http.GetAsync("/api/account")).ExpectAsync(HttpStatusCode.Unauthorized);
            return await user.Http.PostAsJsonAsync("/api/auth/login/2fa", new { code, isRecoveryCode });
        }

        await (await SignInWithAsync("000000", false)).ExpectAsync(HttpStatusCode.BadRequest);
        await (await SignInWithAsync(AuthenticatorCode(key), false)).ExpectAsync(HttpStatusCode.NoContent);
        await (await SignInWithAsync(recovery, true)).ExpectAsync(HttpStatusCode.NoContent);
        await (await SignInWithAsync(recovery, true)).ExpectAsync(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task US2_Sensitive_actions_need_a_password_from_the_last_15_minutes()
    {
        const string code = "password_confirmation_required";
        var user = await factory.RegisterAsync();
        var actions = new Func<Task<HttpResponseMessage>>[]
        {
            () => user.Http.PostAsync("/api/account/2fa/disable", null),
            () => user.Http.PostAsync("/api/account/2fa/recovery-codes", null),
            () => user.Http.PostAsync("/api/account/passkeys/options", null),
            () => user.Http.DeleteAsync("/api/account/passkeys/abc"),
            () => user.Http.PostAsJsonAsync("/api/account/password", new { password = "another-one-22" }),
            () => user.Http.PostAsJsonAsync("/api/account/email", new { email = NewEmail() }),
        };
        foreach (var action in actions) await (await action()).ExpectCodeAsync(HttpStatusCode.Forbidden, code);

        await (await user.Http.PostAsJsonAsync("/api/account/confirm-password", new { password = "wrong-password-1" })).ExpectAsync(HttpStatusCode.BadRequest);
        await (await user.ConfirmPasswordAsync()).ExpectAsync(HttpStatusCode.NoContent);
        await (await actions[0]()).ExpectAsync(HttpStatusCode.NoContent);
        await (await actions[2]()).ExpectAsync(HttpStatusCode.OK); // Still confirmed after the first action.

        try
        {
            factory.Clock.Offset = TimeSpan.FromMinutes(16);
            await (await actions[0]()).ExpectCodeAsync(HttpStatusCode.Forbidden, code);
        }
        finally { factory.Clock.Offset = TimeSpan.Zero; }
    }

    [Fact]
    public async Task Email_and_password_can_be_changed()
    {
        var user = await factory.RegisterAsync();
        await user.ConfirmPasswordAsync();
        var newEmail = NewEmail();

        await (await user.Http.PostAsJsonAsync("/api/account/email", new { email = newEmail })).ExpectAsync(HttpStatusCode.NoContent);
        await (await user.Http.PostAsJsonAsync("/api/auth/confirm-email-change", factory.Mailbox.LatestLink(newEmail))).ExpectAsync(HttpStatusCode.NoContent);
        await (await user.Http.PostAsJsonAsync("/api/account/password", new { password = "another-one-22" })).ExpectAsync(HttpStatusCode.NoContent);

        await (await user.LoginAsync()).ExpectAsync(HttpStatusCode.Unauthorized);
        await (await (user with { Email = newEmail }).LoginAsync("another-one-22")).ExpectAsync(HttpStatusCode.OK);
    }

    [Theory]
    [InlineData("/api/account")]
    [InlineData("/api/spaces")]
    [InlineData("/api/plan")]
    [InlineData("/api/dashboard")]
    [InlineData("/api/spaces/1/testimonials")]
    public async Task Owner_endpoints_refuse_anonymous_people(string url)
    {
        using var anonymous = factory.CreateClient();
        await (await anonymous.GetAsync(url)).ExpectAsync(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task The_development_mailbox_does_not_exist_elsewhere()
    {
        using var client = factory.CreateClient();
        await (await client.GetAsync("/api/dev/emails")).ExpectAsync(HttpStatusCode.NotFound);
    }
}
