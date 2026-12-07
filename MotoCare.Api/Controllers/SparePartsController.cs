using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MotoCare.Api.Data;
using MotoCare.Api.Dtos;
using MotoCare.Api.Models;

namespace MotoCare.Api.Controllers;

[ApiController]
[Route("api/spare-parts")]
public class SparePartsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public SparePartsController(ApplicationDbContext context)
    {
        _context = context;
    }

    [Authorize(Roles = "Admin,Mechanic")]
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var parts = await _context.SpareParts
            .OrderBy(p => p.Name)
            .Select(p => new
            {
                p.Id,
                p.Name,
                p.Price,
                p.Stock,
                isLow = p.Stock <= SparePart.LowStockLevel
            })
            .ToListAsync();

        return Ok(parts);
    }

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<IActionResult> Create(SparePartRequest request)
    {
        var name = request.Name.Trim();

        if (await _context.SpareParts.AnyAsync(p => p.Name == name))
            return BadRequest(new { message = "A part with this name already exists." });

        var part = new SparePart { Name = name, Price = request.Price, Stock = request.Stock };
        _context.SpareParts.Add(part);
        await _context.SaveChangesAsync();

        return Ok(ToResponse(part));
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, SparePartRequest request)
    {
        var part = await _context.SpareParts.FindAsync(id);
        if (part == null)
            return NotFound(new { message = "This spare part was not found." });

        var name = request.Name.Trim();

        if (await _context.SpareParts.AnyAsync(p => p.Name == name && p.Id != id))
            return BadRequest(new { message = "A part with this name already exists." });

        part.Name = name;
        part.Price = request.Price;
        part.Stock = request.Stock;
        await _context.SaveChangesAsync();

        return Ok(ToResponse(part));
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var part = await _context.SpareParts.FindAsync(id);
        if (part == null)
            return NotFound(new { message = "This spare part was not found." });

        if (await _context.RepairParts.AnyAsync(r => r.SparePartId == id))
            return BadRequest(new { message = "This part was used in repairs, so it cannot be deleted. Set its stock to 0 instead." });

        _context.SpareParts.Remove(part);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Spare part deleted." });
    }

    private static object ToResponse(SparePart p)
    {
        return new { p.Id, p.Name, p.Price, p.Stock, isLow = p.Stock <= SparePart.LowStockLevel };
    }
}
