using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace Testimonials.Api.Infrastructure;

public static class ControllerExtensions
{
    /// <summary>A problem response with a machine-readable <c>code</c> the client can act on.</summary>
    public static ObjectResult Fail(this ControllerBase controller, int status, string code, string detail) =>
        controller.Problem(detail: detail, statusCode: status, extensions: new Dictionary<string, object?> { ["code"] = code });

    /// <summary>A validation problem for one field.</summary>
    public static ActionResult Invalid(this ControllerBase controller, string field, string message)
    {
        controller.ModelState.AddModelError(field, message);
        return controller.ValidationProblem();
    }

    public static ActionResult Invalid(this ControllerBase controller, string field, IdentityResult result) =>
        controller.Invalid(field, string.Join(" ", result.Errors.Select(e => e.Description)));

    public static string UserId(this ControllerBase controller) =>
        controller.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? throw new InvalidOperationException("Not signed in.");
}
