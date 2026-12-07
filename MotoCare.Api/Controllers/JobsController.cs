using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MotoCare.Api.Data;
using MotoCare.Api.Services;

namespace MotoCare.Api.Controllers;

[ApiController]
[Route("api/jobs")]
[Authorize(Roles = "Mechanic")]
public class JobsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public JobsController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetMine()
    {
        var mechanicId = CurrentUserId();

        var jobs = await (
            from repair in _context.Repairs
            join request in _context.ServiceRequests on repair.ServiceRequestId equals request.Id
            join motorcycle in _context.Motorcycles on request.MotorcycleId equals motorcycle.Id
            join garage in _context.Garages on repair.GarageId equals garage.Id
            where repair.MechanicId == mechanicId
            orderby repair.CompletedAt.HasValue, request.RequestDate descending
            select new
            {
                repair.Id,
                Plate = motorcycle.PlateNumber,
                motorcycle.Model,
                request.ServiceType,
                request.Description,
                request.Priority,
                request.Status,
                request.AdminNotes,
                Garage = garage.Name,
                repair.Notes,
                repair.LabourCost,
                repair.CompletedAt,
                repair.NextServiceDate
            })
            .AsNoTracking()
            .ToListAsync();

        var partsTotals = await RepairCosts.PartsTotalsAsync(_context, jobs.Select(j => j.Id).ToList());

        return Ok(jobs.Select(j => new
        {
            j.Id,
            j.Plate,
            j.Model,
            j.ServiceType,
            j.Description,
            j.Priority,
            j.Status,
            j.AdminNotes,
            j.Garage,
            j.Notes,
            j.LabourCost,
            PartsTotal = partsTotals.GetValueOrDefault(j.Id),
            j.CompletedAt,
            j.NextServiceDate
        }));
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, UpdateJobRequest request)
    {
        var repair = await _context.Repairs
            .Include(r => r.ServiceRequest)
            .FirstOrDefaultAsync(r => r.Id == id && r.MechanicId == CurrentUserId());

        if (repair == null)
            return NotFound(new { message = "This job was not found." });

        if (repair.CompletedAt != null)
            return BadRequest(new { message = "This job is already completed." });

        if (request.Complete && request.NextServiceDate != null && request.NextServiceDate.Value.Date <= DateTime.Today)
            return BadRequest(new { message = "The next service date must be after today." });

        repair.LabourCost = request.LabourCost;
        repair.Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim();

        if (request.Complete)
        {
            repair.CompletedAt = DateTime.UtcNow;
            repair.NextServiceDate = request.NextServiceDate;
            repair.ServiceRequest!.Status = "Completed";
        }
        else
        {
            repair.ServiceRequest!.Status = "In progress";
        }

        await _context.SaveChangesAsync();

        return Ok(new { message = request.Complete ? "Job completed." : "Job saved." });
    }

    private int CurrentUserId()
    {
        return int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    }
}

public class UpdateJobRequest
{
    [Range(0, 999999999)]
    public decimal LabourCost { get; set; }

    [StringLength(1000)]
    public string? Notes { get; set; }

    public bool Complete { get; set; }

    public DateTime? NextServiceDate { get; set; }
}
