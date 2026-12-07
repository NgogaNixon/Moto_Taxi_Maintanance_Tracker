using System.Net;
using System.Net.Http.Json;

namespace MotoCare.Tests;

public class WorkflowTests : IClassFixture<ApiFactory>
{
    private readonly ApiFactory _api;

    public WorkflowTests(ApiFactory api)
    {
        _api = api;
    }

    private async Task<(HttpClient admin, HttpClient owner, HttpClient mechanic, int requestId, int garageId, int mechanicId)> NewAssignedRequest()
    {
        var admin = await _api.AdminClient();
        var ownerEmail = ApiFactory.Unique("owner") + "@test.local";
        var mechanicEmail = ApiFactory.Unique("mech") + "@test.local";
        await _api.CreateUser(admin, "Test Owner", ownerEmail, "Owner");
        var mechanicId = await _api.CreateUser(admin, "Test Mechanic", mechanicEmail, "Mechanic");

        var garage = await admin.PostAsJsonAsync("/api/garages", new { name = ApiFactory.Unique("Garage "), location = "Kigali" });
        var garageId = (await ApiFactory.Json(garage)).GetProperty("id").GetInt32();

        var owner = await _api.LoginAs(ownerEmail);
        var moto = await owner.PostAsJsonAsync("/api/motorcycles", new { plateNumber = ApiFactory.Unique("RA"), model = "TVS HLX 125", year = 2022 });
        var motoId = (await ApiFactory.Json(moto)).GetProperty("id").GetInt32();

        var request = await owner.PostAsJsonAsync("/api/requests",
            new { motorcycleId = motoId, serviceType = "Brake repair", description = "Brakes squeak", priority = "High" });
        Assert.Equal(HttpStatusCode.OK, request.StatusCode);
        var requestId = (await ApiFactory.Json(request)).GetProperty("id").GetInt32();

        var assign = await admin.PutAsJsonAsync($"/api/requests/{requestId}/assign", new { garageId, mechanicId });
        Assert.Equal(HttpStatusCode.OK, assign.StatusCode);

        var mechanic = await _api.LoginAs(mechanicEmail);
        return (admin, owner, mechanic, requestId, garageId, mechanicId);
    }

    [Fact]
    public async Task Full_repair_workflow_gives_owner_the_total_cost()
    {
        var (admin, owner, mechanic, requestId, garageId, _) = await NewAssignedRequest();

        var part = await admin.PostAsJsonAsync("/api/spare-parts", new { name = ApiFactory.Unique("Brake pads "), price = 5000, stock = 10 });
        var partId = (await ApiFactory.Json(part)).GetProperty("id").GetInt32();

        var jobs = await ApiFactory.Json(await mechanic.GetAsync("/api/jobs"));
        Assert.Equal(1, jobs.GetArrayLength());
        var jobId = jobs[0].GetProperty("id").GetInt32();

        var used = await mechanic.PostAsJsonAsync($"/api/repairs/{jobId}/parts", new { sparePartId = partId, quantity = 2 });
        Assert.Equal(HttpStatusCode.OK, used.StatusCode);
        Assert.Equal(8, (await ApiFactory.Json(used)).GetProperty("stockLeft").GetInt32());

        var nextService = DateTime.Today.AddDays(90).ToString("yyyy-MM-dd");
        var done = await mechanic.PutAsJsonAsync($"/api/jobs/{jobId}",
            new { labourCost = 8000, notes = "Changed pads", complete = true, nextServiceDate = nextService });
        Assert.Equal(HttpStatusCode.OK, done.StatusCode);

        var details = await ApiFactory.Json(await owner.GetAsync($"/api/requests/{requestId}"));
        Assert.Equal("Completed", details.GetProperty("status").GetString());

        var costs = await ApiFactory.Json(await owner.GetAsync("/api/my-repairs"));
        Assert.Equal(18000m, costs.GetProperty("totalSpent").GetDecimal());

        var income = await ApiFactory.Json(await admin.GetAsync("/api/reports/monthly-income"));
        Assert.Contains(income.EnumerateArray(), row => row.GetProperty("income").GetDecimal() >= 18000m);

        var deleteGarage = await admin.DeleteAsync($"/api/garages/{garageId}");
        Assert.Equal(HttpStatusCode.BadRequest, deleteGarage.StatusCode);
    }

    [Fact]
    public async Task Admin_list_is_filtered_by_status_and_paged()
    {
        var (admin, _, _, requestId, _, _) = await NewAssignedRequest();

        var assigned = await ApiFactory.Json(await admin.GetAsync("/api/requests/admin?status=Assigned"));
        Assert.Equal(50, assigned.GetProperty("pageSize").GetInt32());
        Assert.All(assigned.GetProperty("items").EnumerateArray(),
            item => Assert.Equal("Assigned", item.GetProperty("status").GetString()));
        Assert.Contains(assigned.GetProperty("items").EnumerateArray(), item => item.GetProperty("id").GetInt32() == requestId);

        var pending = await ApiFactory.Json(await admin.GetAsync("/api/requests/admin?status=Pending"));
        Assert.DoesNotContain(pending.GetProperty("items").EnumerateArray(), item => item.GetProperty("id").GetInt32() == requestId);
    }

    [Fact]
    public async Task Owner_repair_costs_only_count_their_own_parts()
    {
        var (admin, owner, mechanic, _, _, _) = await NewAssignedRequest();
        var part = await admin.PostAsJsonAsync("/api/spare-parts", new { name = ApiFactory.Unique("Oil "), price = 7000, stock = 50 });
        var partId = (await ApiFactory.Json(part)).GetProperty("id").GetInt32();
        var jobId = (await ApiFactory.Json(await mechanic.GetAsync("/api/jobs")))[0].GetProperty("id").GetInt32();

        await mechanic.PostAsJsonAsync($"/api/repairs/{jobId}/parts", new { sparePartId = partId, quantity = 1 });
        await mechanic.PutAsJsonAsync($"/api/jobs/{jobId}", new { labourCost = 3000, complete = true });

        var costs = await ApiFactory.Json(await owner.GetAsync("/api/my-repairs"));
        Assert.Equal(10000m, costs.GetProperty("totalSpent").GetDecimal());

        var jobs = await ApiFactory.Json(await mechanic.GetAsync("/api/jobs"));
        Assert.Equal(7000m, jobs[0].GetProperty("partsTotal").GetDecimal());
    }

    [Fact]
    public async Task Completed_job_cannot_be_changed()
    {
        var (_, _, mechanic, _, _, _) = await NewAssignedRequest();
        var jobId = (await ApiFactory.Json(await mechanic.GetAsync("/api/jobs")))[0].GetProperty("id").GetInt32();

        await mechanic.PutAsJsonAsync($"/api/jobs/{jobId}", new { labourCost = 1000, complete = true });

        var again = await mechanic.PutAsJsonAsync($"/api/jobs/{jobId}", new { labourCost = 1, complete = true });
        Assert.Equal(HttpStatusCode.BadRequest, again.StatusCode);
    }

    [Fact]
    public async Task Next_service_date_in_the_past_is_refused()
    {
        var (_, _, mechanic, _, _, _) = await NewAssignedRequest();
        var jobId = (await ApiFactory.Json(await mechanic.GetAsync("/api/jobs")))[0].GetProperty("id").GetInt32();

        var response = await mechanic.PutAsJsonAsync($"/api/jobs/{jobId}",
            new { labourCost = 1000, complete = true, nextServiceDate = DateTime.Today.AddDays(-1).ToString("yyyy-MM-dd") });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Request_cannot_be_assigned_twice()
    {
        var (admin, _, _, requestId, garageId, mechanicId) = await NewAssignedRequest();

        var again = await admin.PutAsJsonAsync($"/api/requests/{requestId}/assign", new { garageId, mechanicId });

        Assert.Equal(HttpStatusCode.BadRequest, again.StatusCode);
    }

    [Fact]
    public async Task Duplicate_plate_is_refused_even_with_spaces_and_lowercase()
    {
        var admin = await _api.AdminClient();
        var email = ApiFactory.Unique("owner") + "@test.local";
        var ownerId = await _api.CreateUser(admin, "Plate Owner", email, "Owner");
        var plate = ApiFactory.Unique("RB").ToUpper();

        var first = await admin.PostAsJsonAsync("/api/motorcycles", new { plateNumber = plate, model = "Bajaj", year = 2021, ownerId });
        Assert.Equal(HttpStatusCode.OK, first.StatusCode);

        var spaced = plate.ToLower().Insert(2, " ");
        var second = await admin.PostAsJsonAsync("/api/motorcycles", new { plateNumber = spaced, model = "Bajaj", year = 2021, ownerId });
        Assert.Equal(HttpStatusCode.BadRequest, second.StatusCode);
    }

    [Fact]
    public async Task Duplicate_garage_name_is_refused()
    {
        var admin = await _api.AdminClient();
        var name = ApiFactory.Unique("Remera ");

        await admin.PostAsJsonAsync("/api/garages", new { name, location = "Kigali" });
        var second = await admin.PostAsJsonAsync("/api/garages", new { name = " " + name.ToUpper(), location = "Kigali" });

        Assert.Equal(HttpStatusCode.BadRequest, second.StatusCode);
    }

    [Fact]
    public async Task Using_more_parts_than_in_stock_is_refused()
    {
        var (admin, _, mechanic, _, _, _) = await NewAssignedRequest();
        var part = await admin.PostAsJsonAsync("/api/spare-parts", new { name = ApiFactory.Unique("Chain "), price = 9000, stock = 1 });
        var partId = (await ApiFactory.Json(part)).GetProperty("id").GetInt32();
        var jobId = (await ApiFactory.Json(await mechanic.GetAsync("/api/jobs")))[0].GetProperty("id").GetInt32();

        var response = await mechanic.PostAsJsonAsync($"/api/repairs/{jobId}/parts", new { sparePartId = partId, quantity = 5 });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
