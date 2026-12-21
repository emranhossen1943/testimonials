using System.Collections.Concurrent;
using System.Net;
using System.Text;
using System.Text.Json.Nodes;
using System.Web;
using Stripe;

namespace Testimonials.Api.Tests.Support;

/// <summary>
/// Answers the few Stripe requests the app makes, from memory. The app still uses the real Stripe.net library,
/// so building requests, reading answers and checking signatures are really tested. No request leaves this process.
/// </summary>
public class FakeStripe : HttpMessageHandler
{
    public const string WebhookSecret = "whsec_fake_for_tests";

    private readonly ConcurrentDictionary<string, JsonObject> _subscriptions = new();
    private int _nextId;

    /// <summary>Every request, for example "POST /v1/customers", with its parameters.</summary>
    public ConcurrentQueue<(string Endpoint, IReadOnlyDictionary<string, string> Parameters)> Requests { get; } = new();
    public bool IsDown { get; set; }

    public IEnumerable<IReadOnlyDictionary<string, string>> RequestsTo(string endpoint) =>
        Requests.Where(r => r.Endpoint == endpoint).Select(r => r.Parameters);

    /// <summary>Adds a subscription, or replaces one with the same id.</summary>
    public string SetSubscription(string customer, string status, string? id = null, DateTime? created = null, DateTime? periodEnd = null, DateTime? cancelAt = null)
    {
        id ??= NewId("sub");
        _subscriptions[id] = new JsonObject
        {
            ["id"] = id, ["object"] = "subscription", ["customer"] = customer, ["status"] = status,
            ["created"] = Unix(created ?? DateTime.UtcNow), ["cancel_at_period_end"] = false,
            ["cancel_at"] = cancelAt is { } date ? Unix(date) : null,
            ["items"] = List(new JsonObject
            {
                ["id"] = $"si_{id}", ["object"] = "subscription_item", ["current_period_end"] = Unix(periodEnd ?? DateTime.UtcNow.AddMonths(1)),
            }),
        };
        return id;
    }

    /// <summary>The body and signature of a webhook, as Stripe would send it.</summary>
    public static (string Json, string Signature) Webhook(string type, JsonObject payload, string? eventId = null, string secret = WebhookSecret)
    {
        var json = new JsonObject
        {
            ["id"] = eventId ?? $"evt_{Guid.NewGuid():N}", ["object"] = "event", ["type"] = type, ["created"] = Unix(DateTime.UtcNow),
            ["api_version"] = StripeConfiguration.ApiVersion, ["data"] = new JsonObject { ["object"] = payload },
        }.ToJsonString();
        return (json, EventUtility.GenerateSignatureHeader(json, secret));
    }

    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
    {
        var endpoint = $"{request.Method} {request.RequestUri!.AbsolutePath}";
        var text = request.Content is null ? request.RequestUri.Query : await request.Content.ReadAsStringAsync(ct);
        var query = HttpUtility.ParseQueryString(text);
        var parameters = query.AllKeys.ToDictionary(key => key!, key => query[key]!);
        Requests.Enqueue((endpoint, parameters));
        await Task.Delay(20, ct); // Gives parallel requests a chance to get in each other's way.

        if (IsDown) return Answer(HttpStatusCode.InternalServerError, new JsonObject { ["error"] = new JsonObject { ["message"] = "Stripe is down." } });
        return endpoint switch
        {
            "POST /v1/customers" => Answer(HttpStatusCode.OK, new JsonObject { ["id"] = NewId("cus"), ["object"] = "customer" }),
            "POST /v1/checkout/sessions" => Answer(HttpStatusCode.OK, new JsonObject
            {
                ["id"] = NewId("cs"), ["object"] = "checkout.session", ["url"] = "https://checkout.stripe.test/pay",
            }),
            "POST /v1/billing_portal/sessions" => Answer(HttpStatusCode.OK, new JsonObject
            {
                ["id"] = NewId("bps"), ["object"] = "billing_portal.session", ["url"] = "https://billing.stripe.test/portal",
            }),
            "GET /v1/subscriptions" => Answer(HttpStatusCode.OK, List([.. _subscriptions.Values
                .Where(s => (string?)s["customer"] == parameters["customer"])
                .OrderByDescending(s => (long)s["created"]!) // Newest first, like Stripe.
                .Select(s => s.DeepClone())])),
            _ => Answer(HttpStatusCode.NotFound, new JsonObject { ["error"] = new JsonObject { ["message"] = $"The fake doesn't know {endpoint}." } }),
        };
    }

    private string NewId(string prefix) => $"{prefix}_{Interlocked.Increment(ref _nextId)}_{Guid.NewGuid():N}";
    private static long Unix(DateTime date) => new DateTimeOffset(date, TimeSpan.Zero).ToUnixTimeSeconds();
    private static JsonObject List(params JsonNode[] items) => new() { ["object"] = "list", ["has_more"] = false, ["data"] = new JsonArray(items) };
    private static HttpResponseMessage Answer(HttpStatusCode status, JsonObject body) =>
        new(status) { Content = new StringContent(body.ToJsonString(), Encoding.UTF8, "application/json") };
}
