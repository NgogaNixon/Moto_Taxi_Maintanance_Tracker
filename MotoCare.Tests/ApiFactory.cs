using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using MotoCare.Api.Data;
using OtpNet;

namespace MotoCare.Tests;

public class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string AdminEmail = "admin@test.local";
    public const string AdminPassword = "Test-Admin#2026";
    public const string Password = "Kigali-Moto#2026x";

    private readonly string _database = "MotoCareTests_" + Guid.NewGuid().ToString("N");

    public string AdminSecret { get; private set; } = string.Empty;

    protected virtual int LoginLimit => 1000;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        var server = Environment.GetEnvironmentVariable("TEST_SQL")
            ?? "Server=(localdb)\\MSSQLLocalDB;Trusted_Connection=True;TrustServerCertificate=True";

        builder.UseSetting("ConnectionStrings:DefaultConnection", $"{server};Database={_database}");
        builder.UseSetting("SeedAdmin:Email", AdminEmail);
        builder.UseSetting("SeedAdmin:Password", AdminPassword);
        builder.UseSetting("RateLimit:LoginPerMinute", LoginLimit.ToString());
    }

    public async Task InitializeAsync()
    {
        var client = CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/login", new { email = AdminEmail, password = AdminPassword });
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        AdminSecret = body.GetProperty("setupKey").GetString()!;
    }

    public new async Task DisposeAsync()
    {
        using (var scope = Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
            await db.Database.EnsureDeletedAsync();
        }
        await base.DisposeAsync();
    }

    public string AdminCode()
    {
        return new Totp(Base32Encoding.ToBytes(AdminSecret)).ComputeTotp();
    }

    public async Task<HttpClient> AdminClient()
    {
        var client = CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/login",
            new { email = AdminEmail, password = AdminPassword, code = AdminCode() });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return client;
    }

    public async Task<int> CreateUser(HttpClient admin, string name, string email, string role)
    {
        var response = await admin.PostAsJsonAsync("/api/users",
            new { fullName = name, email, password = Password, role });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await Json(response)).GetProperty("id").GetInt32();
    }

    public async Task<HttpClient> LoginAs(string email)
    {
        var client = CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/login", new { email, password = Password });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return client;
    }

    public static async Task<JsonElement> Json(HttpResponseMessage response)
    {
        return await response.Content.ReadFromJsonAsync<JsonElement>();
    }

    public static string Unique(string text)
    {
        return text + Guid.NewGuid().ToString("N")[..6];
    }
}

public class LowLimitApiFactory : ApiFactory
{
    protected override int LoginLimit => 3;
}
