using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Testimonials.Api.Auth;
using Testimonials.Api.Billing;
using Testimonials.Api.Data;
using Testimonials.Api.Email;
using Testimonials.Api.Infrastructure;
using Testimonials.Api.Plans;
using Testimonials.Api.Submissions;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("Default")));

builder.Services.Configure<AppOptions>(builder.Configuration.GetSection("App"));
builder.Services.Configure<SmtpOptions>(builder.Configuration.GetSection("Smtp"));
builder.Services.Configure<StripeOptions>(builder.Configuration.GetSection("Stripe"));

builder.AddAppAuth();
builder.Services.AddAuthorization();
builder.Services.AddRateLimits(builder.Configuration);

if (builder.Environment.IsDevelopment())
{
    builder.Services.AddSingleton<DevelopmentEmailSender>();
    builder.Services.AddSingleton<IEmailSender>(services => services.GetRequiredService<DevelopmentEmailSender>());
}
else
{
    builder.Services.AddSingleton<SmtpEmailSender>();
    builder.Services.AddSingleton<BackgroundEmailSender>();
    builder.Services.AddSingleton<IEmailSender>(services => services.GetRequiredService<BackgroundEmailSender>());
    builder.Services.AddHostedService(services => services.GetRequiredService<BackgroundEmailSender>());
}

builder.Services.AddScoped<PlanLimits>();
builder.Services.AddHttpClient<StripeBilling>(http => http.Timeout = TimeSpan.FromSeconds(20));
builder.Services.AddScoped<StripeEventProcessor>();
builder.Services.AddSingleton<IPhotoStorage, DiskPhotoStorage>();

builder.Services.AddControllers().AddJsonOptions(options =>
    options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false)));
builder.Services.AddProblemDetails();
builder.Services.AddOpenApi();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapGet("/api/dev/emails", (string? to, DevelopmentEmailSender emails) => emails.Latest(to));

    // One command is enough to run the app locally: the database is created or updated on start.
    await using var scope = app.Services.CreateAsyncScope();
    await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();

    if (args.Contains("seed-demo"))
    {
        await DemoData.SeedAsync(scope.ServiceProvider);
        return;
    }
}
else
{
    app.UseExceptionHandler();
    // Not in development: the Vite proxy calls the API over plain http.
    app.UseHttpsRedirection();
    // In development Vite serves the client.
    app.UseBuiltClient();
}

// Gives empty error responses, such as a 404 for an unknown route, a problem details body.
app.UseStatusCodePages();

app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

// Controllers need a signed-in user unless they opt out with [AllowAnonymous].
app.MapControllers().RequireAuthorization();

app.Run();
