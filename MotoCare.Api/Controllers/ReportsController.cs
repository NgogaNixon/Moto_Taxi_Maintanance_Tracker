using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MotoCare.Api.Data;
using MotoCare.Api.Models;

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
}


