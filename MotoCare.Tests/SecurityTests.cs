using System.Net;
using System.Net.Http.Json;

namespace MotoCare.Tests;

public class SecurityTests : IClassFixture<ApiFactory>
{
    private readonly ApiFactory _api;

    public SecurityTests(ApiFactory api)
    {
        _api = api;
    }

    [Theory]
    [InlineData("/api/motorcycles")]
    [InlineData("/api/garages")]
    [InlineData("/api/users")]
    [InlineData("/api/requests")]
    [InlineData("/api/jobs")]
    [InlineData("/api/reports/monthly-income")]
    public async Task Protected_endpoints_reject_requests_without_login(string url)
    {
        var response = await _api.CreateClient().GetAsync(url);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Wrong_password_is_rejected()
    {
        var response = await _api.CreateClient().PostAsJsonAsync("/api/auth/login",
            new { email = ApiFactory.AdminEmail, password = "Wrong-Password#1" });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Admin_password_alone_does_not_sign_in()
    {
        var client = _api.CreateClient();

        var login = await client.PostAsJsonAsync("/api/auth/login",
            new { email = ApiFactory.AdminEmail, password = ApiFactory.AdminPassword });
        Assert.True((await ApiFactory.Json(login)).GetProperty("mfaRequired").GetBoolean());

        var users = await client.GetAsync("/api/users");
        Assert.Equal(HttpStatusCode.Unauthorized, users.StatusCode);
    }

    [Fact]
    public async Task Admin_wrong_code_is_rejected_and_right_code_signs_in()
    {
        var client = _api.CreateClient();

        var wrong = await client.PostAsJsonAsync("/api/auth/login",
            new { email = ApiFactory.AdminEmail, password = ApiFactory.AdminPassword, code = "000000" });
        Assert.Equal(HttpStatusCode.Unauthorized, wrong.StatusCode);

        var right = await client.PostAsJsonAsync("/api/auth/login",
            new { email = ApiFactory.AdminEmail, password = ApiFactory.AdminPassword, code = _api.AdminCode() });
        Assert.Equal(HttpStatusCode.OK, right.StatusCode);

        var users = await client.GetAsync("/api/users");
        Assert.Equal(HttpStatusCode.OK, users.StatusCode);
    }

    [Fact]
    public async Task Logout_ends_the_session()
    {
        var admin = await _api.AdminClient();

        await admin.PostAsync("/api/auth/logout", null);
        var response = await admin.GetAsync("/api/users");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Owner_and_mechanic_cannot_use_admin_endpoints()
    {
        var admin = await _api.AdminClient();
        var ownerEmail = ApiFactory.Unique("owner") + "@test.local";
        var mechanicEmail = ApiFactory.Unique("mech") + "@test.local";
        await _api.CreateUser(admin, "Owner", ownerEmail, "Owner");
        await _api.CreateUser(admin, "Mechanic", mechanicEmail, "Mechanic");
        var owner = await _api.LoginAs(ownerEmail);
        var mechanic = await _api.LoginAs(mechanicEmail);

        Assert.Equal(HttpStatusCode.Forbidden, (await owner.GetAsync("/api/users")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await owner.GetAsync("/api/reports/low-stock")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await mechanic.PostAsJsonAsync("/api/garages", new { name = "X", location = "Y" })).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await mechanic.GetAsync("/api/requests")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await owner.GetAsync("/api/jobs")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await owner.GetAsync("/api/requests/admin")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await mechanic.GetAsync("/api/requests/admin")).StatusCode);

        Assert.Equal(HttpStatusCode.OK, (await admin.GetAsync("/api/users")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await mechanic.GetAsync("/api/garages")).StatusCode);
    }

    [Fact]
    public async Task Owner_cannot_see_or_change_another_owners_motorcycle()
    {
        var admin = await _api.AdminClient();
        var aliceEmail = ApiFactory.Unique("alice") + "@test.local";
        var bobEmail = ApiFactory.Unique("bob") + "@test.local";
        await _api.CreateUser(admin, "Alice", aliceEmail, "Owner");
        await _api.CreateUser(admin, "Bob", bobEmail, "Owner");
        var alice = await _api.LoginAs(aliceEmail);
        var bob = await _api.LoginAs(bobEmail);

        var created = await alice.PostAsJsonAsync("/api/motorcycles", new { plateNumber = ApiFactory.Unique("RC"), model = "TVS", year = 2020 });
        var motoId = (await ApiFactory.Json(created)).GetProperty("id").GetInt32();

        Assert.Equal(HttpStatusCode.OK, (await alice.GetAsync($"/api/motorcycles/{motoId}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await bob.GetAsync($"/api/motorcycles/{motoId}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await bob.DeleteAsync($"/api/motorcycles/{motoId}")).StatusCode);

        var request = await bob.PostAsJsonAsync("/api/requests",
            new { motorcycleId = motoId, serviceType = "Oil change", description = "Not my bike" });
        Assert.Equal(HttpStatusCode.BadRequest, request.StatusCode);
    }

    [Fact]
    public async Task Invalid_input_gets_a_clear_error_without_internal_details()
    {
        var admin = await _api.AdminClient();

        var response = await admin.PostAsJsonAsync("/api/garages", new { name = "", location = new string('x', 500) });
        var text = await response.Content.ReadAsStringAsync();

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.DoesNotContain("Exception", text);
        Assert.DoesNotContain("at MotoCare", text);
    }

    [Fact]
    public async Task Weak_password_is_refused_when_admin_creates_a_user()
    {
        var admin = await _api.AdminClient();

        var response = await admin.PostAsJsonAsync("/api/users",
            new { fullName = "Weak", email = ApiFactory.Unique("weak") + "@test.local", password = "password1", role = "Owner" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}

public class RateLimitTests : IClassFixture<LowLimitApiFactory>
{
    private readonly LowLimitApiFactory _api;

    public RateLimitTests(LowLimitApiFactory api)
    {
        _api = api;
    }

    [Fact]
    public async Task Too_many_login_attempts_are_blocked()
    {
        var client = _api.CreateClient();
        HttpResponseMessage? last = null;

        for (var i = 0; i < 5; i++)
        {
            last = await client.PostAsJsonAsync("/api/auth/login",
                new { email = "someone@test.local", password = "Wrong-Password#1" });
        }

        Assert.Equal(HttpStatusCode.TooManyRequests, last!.StatusCode);
        Assert.Contains("Too many attempts", await last.Content.ReadAsStringAsync());
    }
}
