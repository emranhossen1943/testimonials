using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Testimonials.Api.Data;

namespace Testimonials.Api.Tests;

/// <summary>
/// Runs the API in memory against its own LocalDB database, which is created from the real migrations
/// and dropped at the end of the run. The development database is never used.
/// </summary>
public sealed class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private const string ServerConnection = @"Server=(localdb)\MSSQLLocalDB;Trusted_Connection=True;";
    private const string DatabasePrefix = "Testimonials_Test_";

    public string DatabaseName { get; } = $"{DatabasePrefix}{Guid.NewGuid():N}";

    public async ValueTask InitializeAsync()
    {
        await DropLeftoverDatabasesAsync();

        await using var scope = Services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
    }

    public override async ValueTask DisposeAsync()
    {
        await using (var scope = Services.CreateAsyncScope())
        {
            await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.EnsureDeletedAsync();
        }

        await base.DisposeAsync();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:Default", $"{ServerConnection}Database={DatabaseName}");

        // Makes controllers that exist only in this test project reachable.
        builder.ConfigureTestServices(services =>
            services.AddControllers().AddApplicationPart(typeof(ApiFactory).Assembly));
    }

    /// <summary>Removes databases left by crashed runs. Only those over a day old, so parallel runs are safe.</summary>
    private static async Task DropLeftoverDatabasesAsync()
    {
        await using var connection = new SqlConnection($"{ServerConnection}Database=master");
        await connection.OpenAsync();

        await using var command = connection.CreateCommand();
        command.CommandText = """
            DECLARE @sql nvarchar(max) = N'';
            SELECT @sql += N'ALTER DATABASE ' + QUOTENAME(name) + N' SET SINGLE_USER WITH ROLLBACK IMMEDIATE; '
                         + N'DROP DATABASE ' + QUOTENAME(name) + N'; '
            FROM sys.databases
            WHERE LEFT(name, LEN(@prefix)) = @prefix AND create_date < DATEADD(day, -1, GETDATE());
            EXEC sp_executesql @sql;
            """;
        command.Parameters.AddWithValue("@prefix", DatabasePrefix);
        await command.ExecuteNonQueryAsync();
    }
}

/// <summary>Put <c>[Collection(ApiCollection.Name)]</c> on a test class to share one API and database.</summary>
[CollectionDefinition(Name)]
public sealed class ApiCollection : ICollectionFixture<ApiFactory>
{
    public const string Name = "Api";
}
