
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MotoCare.Api.Data;
using MotoCare.Api.Models;

namespace MotoCare.Api.Controllers;

[ApiController]
[Route("api/requests")]
[Authorize(Roles = "Owner")]
public class ServiceRequestsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public ServiceRequestsController(ApplicationDbContext context)
    {
        _context = context;
    }

    // View requests submitted by the logged-in owner
    [HttpGet]
    public async Task<IActionResult> GetMyRequests()
    {
        var userId = int.Parse(
            User.FindFirstValue(ClaimTypes.NameIdentifier)!
        );

        var requests = await _context.ServiceRequests
            .AsNoTracking()
            .Where(r => r.UserId == userId)
            .OrderByDescending(r => r.RequestDate)
            .Select(r => new
            {
                r.Id,
                r.ServiceType,
                r.Description,
                r.RequestDate,
                r.Status,
                r.Priority,
                Motorcycle = r.Motorcycle!.PlateNumber
            })
            .ToListAsync();

        return Ok(requests);
    }

    // Submit a new service request
    [HttpPost]
    public async Task<IActionResult> CreateRequest(
        CreateServiceRequestDto request)
    {
        var userId = int.Parse(
            User.FindFirstValue(ClaimTypes.NameIdentifier)!
        );

        var motorcycle = await _context.Motorcycles
            .FirstOrDefaultAsync(m =>
                m.Id == request.MotorcycleId &&
                m.OwnerId == userId
            );

        if (motorcycle == null)
        {
            return BadRequest(new
            {
                message = "The selected motorcycle was not found."
            });
        }

        var serviceRequest = new ServiceRequest
        {
            MotorcycleId = request.MotorcycleId,
            UserId = userId,
            ServiceType = request.ServiceType.Trim(),
            Description = request.Description.Trim(),
            Priority = request.Priority,
            RequestDate = DateTime.UtcNow,
            Status = "Pending"
        };

        _context.ServiceRequests.Add(serviceRequest);
        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Your service request was submitted successfully.",
            id = serviceRequest.Id
        });
    }
}

public class CreateServiceRequestDto
{
    public int MotorcycleId { get; set; }

    public string ServiceType { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public string? Priority { get; set; }
}
