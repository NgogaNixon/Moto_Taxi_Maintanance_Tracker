using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MotoCare.Api.Data;
using MotoCare.Api.Dtos;
using MotoCare.Api.Models;
using System.Security.Claims;

namespace MotoCare.Api.Controllers;

[ApiController]
[Authorize(Roles = "Mechanic")]
[Route("api/repairs/{repairId:int}/parts")]
public class RepairPartsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public RepairPartsController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(int repairId)
    {
        if (!await IsMyRepair(repairId))
            return NotFound(new { message = "This repair was not found." });

        var parts = await _context.RepairParts
            .Where(r => r.RepairId == repairId)
            .OrderBy(r => r.Id)
            .Select(r => new
            {
                r.Id,
                r.SparePartId,
                name = r.SparePart!.Name,
                r.Quantity,
                r.UnitPrice,
                lineTotal = r.Quantity * r.UnitPrice
            })
            .ToListAsync();

        return Ok(new { repairId, partsTotal = parts.Sum(p => p.lineTotal), parts });
    }

    [HttpPost]
    public async Task<IActionResult> Add(int repairId, AddRepairPartRequest request)
    {
        if (!await IsMyRepair(repairId))
            return NotFound(new { message = "This repair was not found." });

        if (await IsCompleted(repairId))
            return BadRequest(new { message = "This job is completed, so its parts cannot be changed." });

        var partId = request.SparePartId;
        var quantity = request.Quantity;

        var part = await _context.SpareParts.AsNoTracking().FirstOrDefaultAsync(p => p.Id == partId);
        if (part == null)
            return NotFound(new { message = "This spare part does not exist." });

        await using var transaction = await _context.Database.BeginTransactionAsync();

        var updated = await _context.SpareParts
            .Where(p => p.Id == partId && p.Stock >= quantity)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.Stock, p => p.Stock - quantity));

        if (updated == 0)
        {
            var left = await _context.SpareParts.Where(p => p.Id == partId).Select(p => p.Stock).FirstAsync();
            return BadRequest(new { message = $"Not enough stock for {part.Name}. You asked for {quantity} but only {left} left." });
        }

        var repairPart = new RepairPart
        {
            RepairId = repairId,
            SparePartId = partId,
            Quantity = quantity,
            UnitPrice = part.Price
        };
        _context.RepairParts.Add(repairPart);
        await _context.SaveChangesAsync();
        await transaction.CommitAsync();

        var stockLeft = await _context.SpareParts.Where(p => p.Id == partId).Select(p => p.Stock).FirstAsync();

        return Ok(new
        {
            repairPart.Id,
            repairPart.SparePartId,
            name = part.Name,
            repairPart.Quantity,
            repairPart.UnitPrice,
            lineTotal = quantity * part.Price,
            stockLeft,
            isLow = stockLeft <= SparePart.LowStockLevel
        });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Remove(int repairId, int id)
    {
        if (!await IsMyRepair(repairId))
            return NotFound(new { message = "This repair was not found." });

        if (await IsCompleted(repairId))
            return BadRequest(new { message = "This job is completed, so its parts cannot be changed." });

        var repairPart = await _context.RepairParts.FirstOrDefaultAsync(r => r.Id == id && r.RepairId == repairId);
        if (repairPart == null)
            return NotFound(new { message = "This part was not found on this repair." });

        var partId = repairPart.SparePartId;
        var quantity = repairPart.Quantity;

        await using var transaction = await _context.Database.BeginTransactionAsync();

        await _context.SpareParts
            .Where(p => p.Id == partId)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.Stock, p => p.Stock + quantity));

        _context.RepairParts.Remove(repairPart);
        await _context.SaveChangesAsync();
        await transaction.CommitAsync();

        var stockLeft = await _context.SpareParts.Where(p => p.Id == partId).Select(p => p.Stock).FirstAsync();

        return Ok(new
        {
            message = "Part removed and stock restored.",
            sparePartId = partId,
            stockLeft,
            isLow = stockLeft <= SparePart.LowStockLevel
        });
    }

    private async Task<bool> IsCompleted(int repairId)
    {
        return await _context.Repairs.AnyAsync(r => r.Id == repairId && r.CompletedAt != null);
    }

    private async Task<bool> IsMyRepair(int repairId)
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        return await _context.Repairs.AnyAsync(r => r.Id == repairId && r.MechanicId == userId);
    }
}




