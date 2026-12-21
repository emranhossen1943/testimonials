namespace Testimonials.Api.Billing;

/// <summary>Kept in user secrets or environment variables. See docs/stripe-setup.md.</summary>
public class StripeOptions
{
    public string SecretKey { get; set; } = "";
    public string WebhookSecret { get; set; } = "";
    /// <summary>The monthly Pro price in Stripe.</summary>
    public string PriceId { get; set; } = "";
    /// <summary>Only for tests: the address of a fake Stripe server.</summary>
    public string? ApiBase { get; set; }

    // Without the webhook secret people could pay but would stay on Free.
    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(SecretKey) && !string.IsNullOrWhiteSpace(WebhookSecret) && !string.IsNullOrWhiteSpace(PriceId);
}
