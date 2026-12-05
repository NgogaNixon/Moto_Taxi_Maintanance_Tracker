using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MotoCare.Api.Data;

namespace MotoCare.Api.Controllers;

[ApiController]
[Route("api/motorcycles")]
[Authorize(Roles = "Owner")]
public class MotorcyclesController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public MotorcyclesController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetMyMotorcycles()
    {
        var userId = int.Parse(
            User.FindFirstValue(ClaimTypes.NameIdentifier)!
        );

        var motorcycles = await _context.Motorcycles
            .Where(m => m.OwnerId == userId)
            .Select(m => new
            {
                m.Id,
                m.PlateNumber,
                m.Model,
                m.Year
            })
            .ToListAsync();

        return Ok(motorcycles);
    }
}