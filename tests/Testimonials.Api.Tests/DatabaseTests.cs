using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Testimonials.Api.Data;
using Testimonials.Api.Tests.Support;

namespace Testimonials.Api.Tests;

[Collection(ApiCollection.Name)]
public class DatabaseTests(ApiFactory factory)
{
    [Fact]
    public async Task Tests_use_their_own_fully_migrated_database()
    {
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        Assert.Equal(factory.DatabaseName, db.Database.GetDbConnection().Database);
        Assert.Empty(await db.Database.GetPendingMigrationsAsync(TestContext.Current.CancellationToken));
        Assert.False(await db.Users.AnyAsync(u => u.Id == "missing", TestContext.Current.CancellationToken));
    }
}
