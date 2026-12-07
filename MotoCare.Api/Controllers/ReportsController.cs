using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MotoCare.Api.Data;
using MotoCare.Api.Models;
using MotoCare.Api.Services; // 

namespace MotoCare.Api.Controllers;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/reports")]
public class ReportsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public ReportsController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet("low-stock")]
    public async Task<IActionResult> LowStock()
    {
        var parts = await _context.SpareParts
            .Where(p => p.Stock <= SparePart.LowStockLevel)
            .OrderBy(p => p.Stock)
            .ThenBy(p => p.Name)
            .Select(p => new { p.Id, p.Name, p.Price, p.Stock })
            .ToListAsync();

        return Ok(new { level = SparePart.LowStockLevel, parts });
    }

    //

    [HttpGet("repairs-per-motorcycle")]
    public async Task<IActionResult> RepairsPerMotorcycle()
    {
        var rows = await RepairCosts.LoadAsync(_context);

        var result = rows
            .GroupBy(r => new { r.MotorcycleId, r.Plate, r.OwnerName })
            .Select(g => new
            {
                motorcycleId = g.Key.MotorcycleId,
                plate = g.Key.Plate,
                owner = g.Key.OwnerName,
                repairs = g.Count(),
                totalCost = g.Sum(r => r.Total)
            })
            .OrderByDescending(x => x.repairs)
            .ThenBy(x => x.plate)
            .ToList();

        return Ok(result);
    }

    [HttpGet("cost-per-owner")]
    public async Task<IActionResult> CostPerOwner()
    {
        var rows = await RepairCosts.LoadAsync(_context);

        var result = rows
            .GroupBy(r => new { r.OwnerId, r.OwnerName })
            .Select(g => new
            {
                ownerId = g.Key.OwnerId,
                ownerName = g.Key.OwnerName,
                repairs = g.Count(),
                labour = g.Sum(r => r.Labour),
                parts = g.Sum(r => r.Parts),
                total = g.Sum(r => r.Total)
            })
            .OrderByDescending(x => x.total)
            .ToList();

        return Ok(result);
    }

    [HttpGet("overdue-services")]
    public async Task<IActionResult> OverdueServices()
    {
        var rows = await RepairCosts.LoadAsync(_context);
        var today = DateTime.UtcNow.Date;

        var result = rows
            .GroupBy(r => r.MotorcycleId)
            .Select(g => g
                .OrderByDescending(r => r.CompletedAt ?? DateTime.MinValue)
                .ThenByDescending(r => r.RepairId)
                .First())
            .Where(r => r.NextServiceDate.HasValue && r.NextServiceDate.Value.Date < today)
            .Select(r => new
            {
                plate = r.Plate,
                owner = r.OwnerName,
                nextServiceDate = r.NextServiceDate,
                daysOverdue = (today - r.NextServiceDate!.Value.Date).Days
            })
            .OrderByDescending(x => x.daysOverdue)
            .ToList();

        return Ok(result);
    }
}