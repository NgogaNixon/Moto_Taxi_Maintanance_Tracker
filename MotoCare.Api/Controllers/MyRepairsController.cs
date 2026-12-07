using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MotoCare.Api.Data;
using MotoCare.Api.Services;

namespace MotoCare.Api.Controllers;

[ApiController]
[Authorize(Roles = "Owner")]
[Route("api/my-repairs")]
public class MyRepairsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public MyRepairsController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetMine()
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var rows = await RepairCosts.LoadAsync(_context, userId);
        var ids = rows.Select(r => r.RepairId).ToList();

        var items = await _context.RepairParts
            .Where(p => ids.Contains(p.RepairId))
            .Select(p => new
            {
                p.RepairId,
                name = p.SparePart!.Name,
                p.Quantity,
                p.UnitPrice,
                lineTotal = p.Quantity * p.UnitPrice
            })
            .ToListAsync();

        var repairs = rows
            .OrderByDescending(r => r.CompletedAt ?? DateTime.MinValue)
            .ThenByDescending(r => r.RepairId)
            .Select(r => new
            {
                r.RepairId,
                r.Plate,
                r.ServiceType,
                r.CompletedAt,
                r.NextServiceDate,
                r.Labour,
                r.Parts,
                r.Total,
                parts = items
                    .Where(i => i.RepairId == r.RepairId)
                    .Select(i => new { i.name, i.Quantity, i.UnitPrice, i.lineTotal })
                    .ToList()
            })
            .ToList();

        return Ok(new { totalSpent = rows.Sum(r => r.Total), repairs });
    }
}




