using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace Testimonials.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options, TimeProvider time) : IdentityDbContext<AppUser>(options)
{
    public DbSet<Space> Spaces => Set<Space>();
    public DbSet<Testimonial> Testimonials => Set<Testimonial>();
    public DbSet<EmbedWidget> EmbedWidgets => Set<EmbedWidget>();
    public DbSet<Subscription> Subscriptions => Set<Subscription>();
    public DbSet<StripeEvent> StripeEvents => Set<StripeEvent>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configuration)
    {
        configuration.Properties<DateTime>().HaveConversion<UtcConverter>();
        configuration.Properties<Theme>().HaveConversion<string>().HaveMaxLength(20).AreUnicode(false);
        configuration.Properties<FieldSetting>().HaveConversion<string>().HaveMaxLength(20).AreUnicode(false);
        configuration.Properties<WidgetLayout>().HaveConversion<string>().HaveMaxLength(20).AreUnicode(false);
        configuration.Properties<WidgetAnimation>().HaveConversion<string>().HaveMaxLength(20).AreUnicode(false);
    }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }

    public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken ct = default)
    {
        var now = time.GetUtcNow().UtcDateTime;
        foreach (var entry in ChangeTracker.Entries<ITimestamped>())
        {
            if (entry.State is EntityState.Added && entry.Entity.CreatedAt == default) entry.Entity.CreatedAt = now;
            if (entry.State is EntityState.Added or EntityState.Modified) entry.Entity.UpdatedAt = now;
        }
        return base.SaveChangesAsync(acceptAllChangesOnSuccess, ct);
    }

    /// <summary>
    /// Makes requests that use the same name wait for each other until the current transaction ends.
    /// Used where a limit is checked before a row is added.
    /// </summary>
    public Task LockAsync(string name, CancellationToken ct = default) =>
        Database.ExecuteSqlAsync($"""
            DECLARE @result int;
            EXEC @result = sp_getapplock @Resource = {name}, @LockMode = 'Exclusive', @LockTimeout = 10000;
            IF @result < 0 THROW 50000, 'Timed out waiting for a lock.', 1;
            """, ct);

    /// <summary>True if saving failed because a unique value is already taken.</summary>
    public static bool IsDuplicate(DbUpdateException exception) =>
        exception.InnerException is SqlException { Number: 2601 or 2627 };

    private sealed class UtcConverter() : ValueConverter<DateTime, DateTime>(
        value => value, value => DateTime.SpecifyKind(value, DateTimeKind.Utc));
}
