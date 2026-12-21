using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Testimonials.Api.Spaces;

namespace Testimonials.Api.Data;

/// <summary>
/// The sample world of docs/data-model.md, for trying the app locally:
/// <c>dotnet run --project src/Testimonials.Api --launch-profile http -- seed-demo</c>
/// </summary>
public static class DemoData
{
    /// <summary>Only for the local demo accounts. The command refuses to run outside development.</summary>
    public const string Password = "demo-password-1";

    private record Quote(int DaysAgo, string Name, string Text, byte? Rating, string? JobTitle = null, string? Company = null,
        bool Favorite = false, bool Wall = false, bool Hidden = false, bool Consent = true);

    public static async Task SeedAsync(IServiceProvider services)
    {
        var db = services.GetRequiredService<AppDbContext>();
        var users = services.GetRequiredService<UserManager<AppUser>>();
        if (await db.Users.AnyAsync(u => u.Email == "alice@sweetcrumbs.example"))
        {
            Console.WriteLine("The demo accounts already exist. Nothing was changed.");
            return;
        }

        await using var transaction = await db.Database.BeginTransactionAsync();
        var alice = await AddUserAsync(users, "alice@sweetcrumbs.example");
        var bilal = await AddUserAsync(users, "bilal@pixelforge.example");
        db.Subscriptions.Add(new Subscription
        {
            UserId = bilal.Id, StripeSubscriptionId = "sub_demo_bilal", Status = "active", CurrentPeriodEnd = DateTime.UtcNow.AddDays(18),
        });

        await AddSpaceAsync(db, new Space
        {
            OwnerId = alice.Id, Slug = "wedding-cakes", Title = "Wedding Cakes", Subtitle = "Sweet Crumbs Bakery",
            Ask = "How was your wedding cake?", Theme = Theme.Sunset, CollectRating = true, PhotoField = FieldSetting.Optional,
        },
        [
            new(41, "Maya Rahman", "Guests are still talking about it! Three tiers of lemon and rose, and not a crumb left.", 5, Favorite: true, Wall: true),
            new(33, "Omar Haddad", "Beautiful cake, a bit late on delivery.", 4, Consent: false),
            new(19, "Elif Kaya", "They redrew the design twice until it matched the lace on my dress.", 5, Wall: true),
            new(6, "মায়া রহমান", "কেকটা অসাধারণ ছিল! 🎂", 5, Wall: true),
        ]);
        await AddSpaceAsync(db, new Space
        {
            OwnerId = alice.Id, Slug = "baking-classes", Title = "Baking Classes", Subtitle = "Saturdays at Sweet Crumbs",
            Ask = "What did you learn in class?", Theme = Theme.Light, CollectRating = false,
        },
        [
            new(27, "Maya Rahman", "Finally nailed sourdough.", null, Wall: true),
            new(12, "Lena Fischer", "Fun and relaxed. I went home with a croissant I'm proud of.", null),
        ]);
        await AddSpaceAsync(db, new Space
        {
            OwnerId = bilal.Id, Slug = "client-projects", Title = "Client Projects", Subtitle = "Pixel Forge",
            Ask = "How was working with us?", Theme = Theme.Dark, CollectRating = true,
            JobTitleField = FieldSetting.Required, CompanyField = FieldSetting.Required, SocialLinkField = FieldSetting.Optional,
        },
        [
            new(84, "Sara Lindqvist", "Shipped on time, and I always knew what was happening. Our sign-ups doubled in the first month.", 5, "CTO", "Acme", Favorite: true, Wall: true),
            new(71, "Tom Becker", "Good work, but the scope kept growing.", 3, "Product Manager", "Globex", Consent: false),
            new(63, "Priya Nair", "They understood our business before they opened a design tool.", 5, "Founder", "Initech", Wall: true),
            new(52, "Jon Park", "Solid team and clean handover.", 4, "Engineering Lead", "Umbrella", Favorite: true, Wall: true, Hidden: true),
            new(44, "Amara Okafor", "The new checkout paid for the whole project within six weeks.", 5, "Head of E-commerce", "Hooli", Wall: true),
            new(30, "Lucas Moreau", "Fast answers, honest estimates, no surprises on the invoice.", 5, "Operations", "Soylent", Wall: true),
            new(22, "Nadia Petrova", "Accessibility wasn't an afterthought. Our support tickets dropped by a third.", 5, "Design Director", "Vandelay", Wall: true),
            new(9, "Hiro Tanaka", "Our editors can finally publish without asking a developer.", 4, "Editor in Chief", "Stark Press", Wall: true),
            new(2, "Fatima Zahra", "We came with a vague idea and left with a product.", 5, "Founder", "Wayne Labs"),
        ]);
        await AddSpaceAsync(db, new Space
        {
            OwnerId = bilal.Id, Slug = "saas-starter-kit", Title = "SaaS Starter Kit", Ask = "What did you build with the kit?",
            Theme = Theme.Ocean, CollectRating = true, CompanyField = FieldSetting.Optional,
        },
        [
            new(58, "Maya Rahman", "Launched my side project in a weekend.", 5, Wall: true),
            new(37, "Ken Adams", "Docs could be better, but the code is easy to follow. 🚀", 4),
            new(15, "Zoe Martin", "Billing worked on the first try. That never happens.", 5, Company: "Fernwood", Wall: true),
            new(4, "Ivan Petrov", "Saved us about two months of boilerplate.", 5, Company: "Northwind", Wall: true),
        ]);

        await transaction.CommitAsync();
        Console.WriteLine($"Added alice@sweetcrumbs.example (Free) and bilal@pixelforge.example (Pro). Password for both: {Password}");
    }

    private static async Task<AppUser> AddUserAsync(UserManager<AppUser> users, string email)
    {
        var user = new AppUser { UserName = email, Email = email, EmailConfirmed = true };
        var result = await users.CreateAsync(user, Password);
        return result.Succeeded ? user : throw new InvalidOperationException(string.Join(" ", result.Errors.Select(e => e.Description)));
    }

    private static async Task AddSpaceAsync(AppDbContext db, Space space, Quote[] quotes)
    {
        // Someone may already use the link.
        space.Slug = Slug.MakeUnique(space.Slug, await db.Spaces.Select(s => s.Slug).ToHashSetAsync());
        db.Spaces.Add(space);
        await db.SaveChangesAsync();
        db.Testimonials.AddRange(quotes.Select((quote, i) => new Testimonial
        {
            SpaceId = space.Id, Text = quote.Text, Rating = quote.Rating, CustomerName = quote.Name,
            CustomerEmail = quote.Name is "Maya Rahman" or "মায়া রহমান" ? "maya@mail.example" : $"{quote.Name.ToLowerInvariant().Replace(' ', '.')}@mail.example",
            JobTitle = quote.JobTitle, Company = quote.Company, ConsentToShare = quote.Consent,
            IsFavorite = quote.Favorite, IsOnWallOfLove = quote.Wall, IsHidden = quote.Hidden,
            CreatedAt = DateTime.UtcNow.AddDays(-quote.DaysAgo).AddMinutes(-37 * i),
        }));
        await db.SaveChangesAsync();
    }
}
