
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
[Authorize(Roles = "Owner,Admin")]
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

        var isAdmin = User.IsInRole("Admin");

        var requests = await RequestRows(
                _context.ServiceRequests.Where(r => isAdmin || r.UserId == userId))
            .OrderByDescending(r => r.RequestDate)
            .ToListAsync();

        return Ok(requests);
    }

    [HttpGet("admin")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> AdminList(string status = "Pending", int page = 1)
    {
        const int pageSize = 50;
        if (page < 1)
            page = 1;

        var counts = await _context.ServiceRequests
            .GroupBy(r => r.Status)
            .Select(g => new { status = g.Key, count = g.Count() })
            .ToListAsync();

        var source = status == "All"
            ? _context.ServiceRequests
            : _context.ServiceRequests.Where(r => r.Status == status);

        var total = counts.Where(c => status == "All" || c.status == status).Sum(c => c.count);

        var items = await RequestRows(source)
            .OrderByDescending(r => r.RequestDate)
            .ThenByDescending(r => r.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return Ok(new { counts, total, page, pageSize, items });
    }

    [HttpPut("{id:int}/assign")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Assign(int id, AssignRequestDto request)
    {
        var serviceRequest = await _context.ServiceRequests.FindAsync(id);

        if (serviceRequest == null)
            return NotFound(new { message = "Service request not found." });

        if (serviceRequest.Status != "Pending")
            return BadRequest(new { message = "Only pending requests can be assigned." });

        if (!await _context.Garages.AnyAsync(g => g.Id == request.GarageId))
            return BadRequest(new { message = "Please choose a garage." });

        if (!await _context.Users.AnyAsync(u => u.Id == request.MechanicId && u.Role == "Mechanic"))
            return BadRequest(new { message = "Please choose a mechanic." });

        _context.Repairs.Add(new Repair
        {
            ServiceRequestId = id,
            GarageId = request.GarageId,
            MechanicId = request.MechanicId
        });

        serviceRequest.Status = "Assigned";
        serviceRequest.AdminNotes = string.IsNullOrWhiteSpace(request.AdminNotes)
            ? null
            : request.AdminNotes.Trim();

        await _context.SaveChangesAsync();

        return Ok(new { message = "Request assigned." });
    }

    [HttpPut("{id:int}/reject")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Reject(int id, RejectRequestDto request)
    {
        var serviceRequest = await _context.ServiceRequests.FindAsync(id);

        if (serviceRequest == null)
            return NotFound(new { message = "Service request not found." });

        if (serviceRequest.Status != "Pending")
            return BadRequest(new { message = "Only pending requests can be rejected." });

        if (string.IsNullOrWhiteSpace(request.AdminNotes))
            return BadRequest(new { message = "Please tell the owner why the request is rejected." });

        serviceRequest.Status = "Rejected";
        serviceRequest.AdminNotes = request.AdminNotes.Trim();

        await _context.SaveChangesAsync();

        return Ok(new { message = "Request rejected." });
    }

    private IQueryable<RequestRow> RequestRows(IQueryable<ServiceRequest> source)
    {
        return from r in source.AsNoTracking()
               join rep in _context.Repairs on r.Id equals rep.ServiceRequestId into reps
               from rep in reps.DefaultIfEmpty()
               join g in _context.Garages on rep.GarageId equals g.Id into gs
               from g in gs.DefaultIfEmpty()
               join m in _context.Users on rep.MechanicId equals m.Id into ms
               from m in ms.DefaultIfEmpty()
               select new RequestRow
               {
                   Id = r.Id,
                   ServiceType = r.ServiceType,
                   Description = r.Description,
                   RequestDate = r.RequestDate,
                   Status = r.Status,
                   Priority = r.Priority,
                   AdminNotes = r.AdminNotes,
                   Motorcycle = r.Motorcycle!.PlateNumber,
                   OwnerName = r.User!.FullName,
                   Garage = g != null ? g.Name : null,
                   Mechanic = m != null ? m.FullName : null,
                   CompletedAt = rep != null ? rep.CompletedAt : null,
                   NextServiceDate = rep != null ? rep.NextServiceDate : null
               };
    }

    [HttpPost]
    [Authorize(Roles = "Owner")]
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

        var isAdmin = User.IsInRole("Admin");

        var request = await RequestRows(
                _context.ServiceRequests.Where(r => r.Id == id && (isAdmin || r.UserId == userId)))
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

public class AssignRequestDto
{
    public int GarageId { get; set; }

    public int MechanicId { get; set; }

    [StringLength(1000)]
    public string? AdminNotes { get; set; }
}

public class RejectRequestDto
{
    [StringLength(1000)]
    public string? AdminNotes { get; set; }
}

public class RequestRow
{
    public int Id { get; set; }
    public string ServiceType { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public DateTime RequestDate { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? Priority { get; set; }
    public string? AdminNotes { get; set; }
    public string Motorcycle { get; set; } = string.Empty;
    public string OwnerName { get; set; } = string.Empty;
    public string? Garage { get; set; }
    public string? Mechanic { get; set; }
    public DateTime? CompletedAt { get; set; }
    public DateTime? NextServiceDate { get; set; }
}
