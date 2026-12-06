
using System.ComponentModel.DataAnnotations;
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

    [HttpGet]
    public async Task<IActionResult> GetMyRequests()
    {
        if (!int.TryParse(
            User.FindFirstValue(ClaimTypes.NameIdentifier),
            out var userId))
        {
            return Unauthorized(new
            {
                message = "Unable to identify the logged-in user."
            });
        }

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

    [HttpPost]
    public async Task<IActionResult> CreateRequest(
        CreateServiceRequestDto request)
    {
        if (!int.TryParse(
            User.FindFirstValue(ClaimTypes.NameIdentifier),
            out var userId))
        {
            return Unauthorized(new
            {
                message = "Unable to identify the logged-in user."
            });
        }

        if (string.IsNullOrWhiteSpace(request.ServiceType))
        {
            return BadRequest(new
            {
                message = "Please select a service type."
            });
        }

        if (string.IsNullOrWhiteSpace(request.Description))
        {
            return BadRequest(new
            {
                message = "Please describe the motorcycle problem."
            });
        }

        var serviceType = request.ServiceType.Trim();
        var description = request.Description.Trim();
        var priority = string.IsNullOrWhiteSpace(request.Priority)
            ? "Normal"
            : request.Priority.Trim();

        var allowedServices = new[]
        {
            "General maintenance",
            "Engine repair",
            "Brake repair",
            "Tyre replacement",
            "Electrical repair",
            "Oil change",
            "Other"
        };

        var allowedPriorities = new[]
        {
            "Normal",
            "High",
            "Urgent"
        };

        if (!allowedServices.Contains(serviceType))
        {
            return BadRequest(new
            {
                message = "Please select a valid service type."
            });
        }

        if (!allowedPriorities.Contains(priority))
        {
            return BadRequest(new
            {
                message = "Please select a valid priority."
            });
        }

        if (description.Length > 1000)
        {
            return BadRequest(new
            {
                message = "Description cannot exceed 1000 characters."
            });
        }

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
            ServiceType = serviceType,
            Description = description,
            Priority = priority,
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

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetRequestDetails(int id)
    {
        if (!int.TryParse(
            User.FindFirstValue(ClaimTypes.NameIdentifier),
            out var userId))
        {
            return Unauthorized(new
            {
                message = "Unable to identify the logged-in user."
            });
        }

        var request = await _context.ServiceRequests
            .AsNoTracking()
            .Where(r => r.Id == id && r.UserId == userId)
            .Select(r => new
            {
                r.Id,
                r.ServiceType,
                r.Description,
                r.RequestDate,
                r.Status,
                r.Priority,
                r.AdminNotes,
                Motorcycle = r.Motorcycle!.PlateNumber
            })
            .FirstOrDefaultAsync();

        if (request == null)
        {
            return NotFound(new
            {
                message = "Service request not found."
            });
        }

        return Ok(request);
    }

}

public class CreateServiceRequestDto
{
    [Range(1, int.MaxValue)]
    public int MotorcycleId { get; set; }

    [Required]
    [StringLength(50)]
    public string ServiceType { get; set; } = string.Empty;

    [Required]
    [StringLength(1000)]
    public string Description { get; set; } = string.Empty;

    [StringLength(20)]
    public string? Priority { get; set; }
}
