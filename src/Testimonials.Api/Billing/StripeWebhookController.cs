using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using Stripe;
using Testimonials.Api.Infrastructure;

namespace Testimonials.Api.Billing;

[ApiController]
[AllowAnonymous] // Stripe proves who it is with a signature.
[Route("api/stripe/webhook")]
public class StripeWebhookController(StripeEventProcessor processor, IOptions<StripeOptions> stripe) : ControllerBase
{
    [HttpPost]
    [RequestSizeLimit(1024 * 1024)]
    public async Task<IActionResult> Receive()
    {
        if (!stripe.Value.IsConfigured)
            return this.Fail(StatusCodes.Status503ServiceUnavailable, "billing_not_configured", "Payments aren't set up on this server yet.");

        // The signature covers the exact text, so read it before anything parses it.
        using var reader = new StreamReader(Request.Body);
        var json = await reader.ReadToEndAsync();
        Event stripeEvent;
        try
        {
            stripeEvent = EventUtility.ConstructEvent(json, Request.Headers["Stripe-Signature"].ToString(), stripe.Value.WebhookSecret, throwOnApiVersionMismatch: false);
        }
        catch (StripeException)
        {
            return this.Fail(StatusCodes.Status400BadRequest, "invalid_signature", "The Stripe signature is missing or wrong.");
        }

        // Stripe tries again later after any answer that isn't a success.
        return await processor.ProcessAsync(stripeEvent) ? Ok() : StatusCode(StatusCodes.Status500InternalServerError);
    }
}
