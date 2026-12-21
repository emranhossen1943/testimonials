using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Testimonials.Api.Data;
using Testimonials.Api.Tests.Support;

namespace Testimonials.Api.Tests;

[Collection(ApiCollection.Name)]
public class BillingTests(ApiFactory factory)
{
    private const string Updated = "customer.subscription.updated";
    private const string Deleted = "customer.subscription.deleted";
    private FakeStripe Stripe => factory.Stripe;

    [Fact]
    public async Task US11_AC1_Billing_shows_both_plans()
    {
        var user = await factory.RegisterAsync();
        var billing = await (await user.Http.GetAsync("/api/billing")).ExpectJsonAsync();

        Assert.Equal("Free", billing.Text("plan"));
        Assert.True(billing.GetProperty("isConfigured").GetBoolean());
        Assert.Equal([("Free", 0m, 3, 100), ("Pro", 9.99m, 25, 1000)], billing.GetProperty("plans").EnumerateArray().Select(p =>
            (p.Text("name"), p.GetProperty("monthlyPrice").GetDecimal(), p.GetProperty("spaceLimit").GetInt32(), p.GetProperty("testimonialLimit").GetInt32())));
    }

    [Fact]
    public async Task US11_AC1_Checkout_uses_one_customer_even_for_quick_clicks()
    {
        var user = await factory.RegisterAsync();
        var clicks = await Task.WhenAll(Enumerable.Range(0, 4).Select(_ => user.Http.PostAsync("/api/billing/checkout", null)));
        foreach (var click in clicks) Assert.Equal("https://checkout.stripe.test/pay", (await click.ExpectJsonAsync()).Text("url"));

        var customer = Assert.Single(Stripe.RequestsTo("POST /v1/customers"), p => p["email"] == user.Email);
        var customerId = await CustomerIdAsync(user);
        var sessions = Stripe.RequestsTo("POST /v1/checkout/sessions").Where(p => p["customer"] == customerId).ToList();
        Assert.Equal(4, sessions.Count);
        Assert.Equal(("subscription", "price_fake_for_tests", "1"), (sessions[0]["mode"], sessions[0]["line_items[0][price]"], sessions[0]["line_items[0][quantity]"]));
        Assert.EndsWith("/billing/success?session_id={CHECKOUT_SESSION_ID}", sessions[0]["success_url"]);
        Assert.EndsWith("/billing", sessions[0]["cancel_url"]);
        Assert.NotEmpty(customer["metadata[userId]"]);
    }

    [Fact]
    public async Task US11_AC3_The_webhook_makes_the_plan_Pro()
    {
        var (user, customer) = await StartCheckoutAsync();
        for (var i = 0; i < 3; i++) await user.CreateSpaceAsync();
        await (await user.Http.PostAsJsonAsync("/api/spaces", SpaceData.Input())).ExpectCodeAsync(HttpStatusCode.Forbidden, "space_limit_reached");

        var renewal = new DateTime(2027, 1, 21, 0, 0, 0, DateTimeKind.Utc);
        Stripe.SetSubscription(customer, "active", periodEnd: renewal);
        Assert.Equal("Free", await PlanAsync(user)); // Paying alone changes nothing.
        await (await SendAsync("checkout.session.completed", customer)).ExpectAsync(HttpStatusCode.OK);

        var billing = await (await user.Http.GetAsync("/api/billing")).ExpectJsonAsync();
        Assert.Equal(("Pro", "active", renewal, false), (billing.Text("plan"), billing.Text("subscriptionStatus"),
            billing.GetProperty("currentPeriodEnd").GetDateTime(), billing.GetProperty("cancelAtPeriodEnd").GetBoolean()));
        await user.CreateSpaceAsync();
    }

    [Fact]
    public async Task US11_AC4_An_event_counts_once_even_when_delivered_at_the_same_moment()
    {
        var (user, customer) = await StartCheckoutAsync();
        Stripe.SetSubscription(customer, "active");
        var id = $"evt_{Guid.NewGuid():N}";
        int Fetches() => Stripe.RequestsTo("GET /v1/subscriptions").Count(p => p["customer"] == customer);
        var before = Fetches();

        foreach (var response in await Task.WhenAll(Enumerable.Range(0, 5).Select(_ => SendAsync(Updated, customer, id))))
            await response.ExpectAsync(HttpStatusCode.OK);
        await (await SendAsync(Updated, customer, id)).ExpectAsync(HttpStatusCode.OK);

        Assert.Equal(before + 1, Fetches());
        Assert.Equal("Pro", await PlanAsync(user));
        Assert.Equal(1, await factory.WithDbAsync(db => db.StripeEvents.CountAsync(e => e.EventId == id)));
        Assert.Equal(1, await factory.WithDbAsync(db => db.Subscriptions.CountAsync(s => db.Users.Any(u => u.Id == s.UserId && u.Email == user.Email))));
    }

    [Fact]
    public async Task Different_events_for_one_customer_can_arrive_together()
    {
        var (user, customer) = await StartCheckoutAsync();
        Stripe.SetSubscription(customer, "active");

        var responses = await Task.WhenAll(new[] { "checkout.session.completed", "customer.subscription.created", Updated }.Select(type => SendAsync(type, customer)));
        foreach (var response in responses) await response.ExpectAsync(HttpStatusCode.OK);
        Assert.Equal("Pro", await PlanAsync(user));
    }

    [Fact]
    public async Task US12_AC2_The_order_of_events_does_not_matter()
    {
        var (user, customer) = await SubscribedAsync();
        Stripe.SetSubscription(customer, "canceled", await SubscriptionIdAsync(user));

        await (await SendAsync(Deleted, customer)).ExpectAsync(HttpStatusCode.OK);
        Assert.Equal("Free", await PlanAsync(user));
        // An "updated" event from before the end, which still says "active".
        await (await SendAsync(Updated, customer)).ExpectAsync(HttpStatusCode.OK);
        Assert.Equal("Free", await PlanAsync(user));
    }

    [Fact]
    public async Task US11_AC4_A_failed_event_is_logged_and_works_when_retried()
    {
        var (user, customer) = await StartCheckoutAsync();
        Stripe.SetSubscription(customer, "active");
        var id = $"evt_{Guid.NewGuid():N}";

        Stripe.IsDown = true;
        try { await (await SendAsync(Updated, customer, id)).ExpectAsync(HttpStatusCode.InternalServerError); }
        finally { Stripe.IsDown = false; }
        var failed = await EventAsync(id);
        Assert.Null(failed.ProcessedAt);
        Assert.Contains("Stripe is down.", failed.Error);
        Assert.Equal("Free", await PlanAsync(user));

        await (await SendAsync(Updated, customer, id)).ExpectAsync(HttpStatusCode.OK);
        var processed = await EventAsync(id);
        Assert.NotNull(processed.ProcessedAt);
        Assert.Null(processed.Error);
        Assert.Equal("Pro", await PlanAsync(user));
    }

    [Fact]
    public async Task US11_AC3_A_wrong_signature_is_refused()
    {
        var (user, customer) = await StartCheckoutAsync();
        Stripe.SetSubscription(customer, "active");
        var id = $"evt_{Guid.NewGuid():N}";

        var (json, signature) = FakeStripe.Webhook(Updated, SubscriptionOf(customer), id);
        var (_, forged) = FakeStripe.Webhook(Updated, SubscriptionOf(customer), id, secret: "whsec_someone_else");
        await (await PostWebhookAsync(json, forged)).ExpectCodeAsync(HttpStatusCode.BadRequest, "invalid_signature");
        await (await PostWebhookAsync(json, null)).ExpectCodeAsync(HttpStatusCode.BadRequest, "invalid_signature");
        await (await PostWebhookAsync(json, "nonsense")).ExpectCodeAsync(HttpStatusCode.BadRequest, "invalid_signature");
        await (await PostWebhookAsync(json.Replace("active", "trialing"), signature)).ExpectCodeAsync(HttpStatusCode.BadRequest, "invalid_signature");

        Assert.Equal("Free", await PlanAsync(user));
        Assert.False(await factory.WithDbAsync(db => db.StripeEvents.AnyAsync(e => e.EventId == id)));
    }

    [Fact]
    public async Task US11_AC3_A_late_event_for_an_old_subscription_keeps_the_new_one()
    {
        var (user, customer) = await SubscribedAsync();
        var old = await SubscriptionIdAsync(user);
        Stripe.SetSubscription(customer, "canceled", old, created: DateTime.UtcNow.AddMonths(-2));
        await SendAsync(Deleted, customer);
        Assert.Equal("Free", await PlanAsync(user));

        // Subscribing again uses the same customer.
        await (await user.Http.PostAsync("/api/billing/checkout", null)).ExpectAsync(HttpStatusCode.OK);
        Assert.Equal(customer, await CustomerIdAsync(user));
        var current = Stripe.SetSubscription(customer, "active");
        await SendAsync("customer.subscription.created", customer);

        await (await SendAsync(Deleted, customer)).ExpectAsync(HttpStatusCode.OK);
        Assert.Equal(("Pro", current), (await PlanAsync(user), await SubscriptionIdAsync(user)));
    }

    [Fact]
    public async Task US12_AC2_When_the_subscription_ends_data_stays_and_new_spaces_are_blocked()
    {
        var (user, customer) = await SubscribedAsync();
        for (var i = 0; i < 4; i++) await user.CreateSpaceAsync();
        var full = (await (await user.Http.GetAsync("/api/spaces")).ExpectJsonAsync())[0];
        await factory.AddTestimonialsAsync(full.Id(), 101);
        Stripe.SetSubscription(customer, "canceled", await SubscriptionIdAsync(user));
        await (await SendAsync(Deleted, customer)).ExpectAsync(HttpStatusCode.OK);

        var plan = await (await user.Http.GetAsync("/api/plan")).ExpectJsonAsync();
        Assert.Equal(("Free", 3, 4), (plan.Text("name"), plan.GetProperty("spaceLimit").GetInt32(), plan.GetProperty("spacesUsed").GetInt32()));
        Assert.Equal(4, (await (await user.Http.GetAsync("/api/spaces")).ExpectJsonAsync()).GetArrayLength());
        await (await user.Http.PostAsJsonAsync("/api/spaces", SpaceData.Input())).ExpectCodeAsync(HttpStatusCode.Forbidden, "space_limit_reached");
        await (await user.Http.SubmitAsync(full)).ExpectCodeAsync(HttpStatusCode.Conflict, "not_accepting");
        var inbox = await (await user.Http.GetAsync($"/api/spaces/{full.Id()}/testimonials")).ExpectJsonAsync();
        Assert.Equal(101, inbox.GetProperty("total").GetInt32());
    }

    [Fact]
    public async Task US12_AC1_Canceling_keeps_Pro_until_the_end_date()
    {
        var (user, customer) = await SubscribedAsync();
        var end = new DateTime(2027, 1, 5, 0, 0, 0, DateTimeKind.Utc);
        Stripe.SetSubscription(customer, "active", await SubscriptionIdAsync(user), cancelAt: end);
        await SendAsync(Updated, customer);

        var billing = await (await user.Http.GetAsync("/api/billing")).ExpectJsonAsync();
        Assert.Equal(("Pro", true, end), (billing.Text("plan"), billing.GetProperty("cancelAtPeriodEnd").GetBoolean(), billing.GetProperty("currentPeriodEnd").GetDateTime()));
    }

    [Fact]
    public async Task US11_AC1_Nobody_can_pay_twice()
    {
        var (user, customer) = await StartCheckoutAsync();
        Stripe.SetSubscription(customer, "active");
        // Paid, but the webhook hasn't arrived.
        await (await user.Http.PostAsync("/api/billing/checkout", null)).ExpectCodeAsync(HttpStatusCode.Conflict, "already_pro");
        await SendAsync(Updated, customer);
        await (await user.Http.PostAsync("/api/billing/checkout", null)).ExpectCodeAsync(HttpStatusCode.Conflict, "already_pro");
    }

    [Fact]
    public async Task US12_AC1_The_portal_opens_for_the_own_customer()
    {
        var newcomer = await factory.RegisterAsync();
        await (await newcomer.Http.PostAsync("/api/billing/portal", null)).ExpectCodeAsync(HttpStatusCode.Conflict, "no_subscription");

        var (user, customer) = await SubscribedAsync();
        Assert.Equal("https://billing.stripe.test/portal", (await (await user.Http.PostAsync("/api/billing/portal", null)).ExpectJsonAsync()).Text("url"));
        var request = Assert.Single(Stripe.RequestsTo("POST /v1/billing_portal/sessions"), p => p["customer"] == customer);
        Assert.EndsWith("/billing", request["return_url"]);
    }

    [Theory]
    [InlineData("invoice.paid")]
    [InlineData(Updated)]
    public async Task Events_that_are_not_ours_are_logged_and_accepted(string type)
    {
        var id = $"evt_{Guid.NewGuid():N}";
        await (await SendAsync(type, "cus_of_another_app", id)).ExpectAsync(HttpStatusCode.OK);
        var entry = await EventAsync(id);
        Assert.Equal(type, entry.Type);
        Assert.NotNull(entry.ProcessedAt);
    }

    [Fact]
    public async Task Stripe_being_down_gives_a_clear_error_and_loses_nothing()
    {
        var user = await factory.RegisterAsync();
        Stripe.IsDown = true;
        try { await (await user.Http.PostAsync("/api/billing/checkout", null)).ExpectCodeAsync(HttpStatusCode.BadGateway, "stripe_unavailable"); }
        finally { Stripe.IsDown = false; }
        await (await user.Http.PostAsync("/api/billing/checkout", null)).ExpectAsync(HttpStatusCode.OK);
    }

    [Theory]
    [InlineData("SecretKey")]
    [InlineData("WebhookSecret")]
    [InlineData("PriceId")]
    public async Task US11_AC1_Without_Stripe_settings_everything_but_paying_works(string missing)
    {
        var user = await factory.RegisterAsync();
        await using var unconfigured = factory.WithWebHostBuilder(builder => builder.UseSetting($"Stripe:{missing}", ""));
        user = user with { Http = unconfigured.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost") }) };
        await (await user.LoginAsync()).ExpectAsync(HttpStatusCode.OK);

        Assert.False((await (await user.Http.GetAsync("/api/billing")).ExpectJsonAsync()).GetProperty("isConfigured").GetBoolean());
        foreach (var url in new[] { "/api/billing/checkout", "/api/billing/portal", "/api/stripe/webhook" })
            await (await user.Http.PostAsync(url, null)).ExpectCodeAsync(HttpStatusCode.ServiceUnavailable, "billing_not_configured");
    }

    [Fact]
    public async Task Anonymous_people_are_refused()
    {
        var http = factory.CreateClient();
        await (await http.GetAsync("/api/billing")).ExpectAsync(HttpStatusCode.Unauthorized);
        await (await http.PostAsync("/api/billing/checkout", null)).ExpectAsync(HttpStatusCode.Unauthorized);
        await (await http.PostAsync("/api/billing/portal", null)).ExpectAsync(HttpStatusCode.Unauthorized);
    }

    /// <summary>A user who opened Checkout but hasn't paid, and their Stripe customer id.</summary>
    private async Task<(TestUser User, string Customer)> StartCheckoutAsync()
    {
        var user = await factory.RegisterAsync();
        await (await user.Http.PostAsync("/api/billing/checkout", null)).ExpectAsync(HttpStatusCode.OK);
        return (user, (await CustomerIdAsync(user))!);
    }

    private async Task<(TestUser User, string Customer)> SubscribedAsync()
    {
        var (user, customer) = await StartCheckoutAsync();
        Stripe.SetSubscription(customer, "active");
        await (await SendAsync("customer.subscription.created", customer)).ExpectAsync(HttpStatusCode.OK);
        Assert.Equal("Pro", await PlanAsync(user));
        return (user, customer);
    }

    /// <summary>Sends a signed event. Its content always says "active": what counts is what Stripe answers.</summary>
    private Task<HttpResponseMessage> SendAsync(string type, string customer, string? eventId = null)
    {
        var payload = type == "checkout.session.completed"
            ? new JsonObject { ["id"] = "cs_1", ["object"] = "checkout.session", ["customer"] = customer }
            : SubscriptionOf(customer);
        var (json, signature) = FakeStripe.Webhook(type, payload, eventId);
        return PostWebhookAsync(json, signature);
    }

    private static JsonObject SubscriptionOf(string customer) =>
        new() { ["id"] = "sub_in_event", ["object"] = "subscription", ["customer"] = customer, ["status"] = "active" };

    private Task<HttpResponseMessage> PostWebhookAsync(string json, string? signature)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/stripe/webhook") { Content = new StringContent(json, Encoding.UTF8, "application/json") };
        if (signature is not null) request.Headers.Add("Stripe-Signature", signature);
        return factory.CreateClient().SendAsync(request);
    }

    private static async Task<string> PlanAsync(TestUser user) => (await (await user.Http.GetAsync("/api/plan")).ExpectJsonAsync()).Text("name");

    private Task<string?> CustomerIdAsync(TestUser user) =>
        factory.WithDbAsync(db => db.Users.Where(u => u.Email == user.Email).Select(u => u.StripeCustomerId).SingleAsync());

    private Task<string> SubscriptionIdAsync(TestUser user) => factory.WithDbAsync(db =>
        db.Subscriptions.Where(s => db.Users.Any(u => u.Id == s.UserId && u.Email == user.Email)).Select(s => s.StripeSubscriptionId).SingleAsync());

    private Task<StripeEvent> EventAsync(string id) => factory.WithDbAsync(db => db.StripeEvents.AsNoTracking().SingleAsync(e => e.EventId == id));
}
