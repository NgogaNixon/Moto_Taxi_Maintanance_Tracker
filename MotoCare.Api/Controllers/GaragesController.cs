using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MotoCare.Api.Data;
using MotoCare.Api.Dtos;
using MotoCare.Api.Models;

namespace MotoCare.Api.Controllers;

[ApiController]
[Route("api/garages")]
[Authorize]
public class GaragesController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public GaragesController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var garages = await _context.Garages.OrderBy(g => g.Name).ToListAsync();
        return Ok(garages);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetOne(int id)
    {
        var garage = await _context.Garages.FindAsync(id);

        if (garage == null)
            return NotFound(new { message = "Garage not found." });

        return Ok(garage);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create(GarageRequest request)
    {
        var name = request.Name.Trim();

        if (await NameTaken(name, 0))
            return BadRequest(new { message = "A garage with this name already exists." });

        var garage = new Garage
        {
            Name = name,
            Location = request.Location.Trim()
        };

        _context.Garages.Add(garage);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Garage added.", garage.Id });
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(int id, GarageRequest request)
    {
        var garage = await _context.Garages.FindAsync(id);

        if (garage == null)
            return NotFound(new { message = "Garage not found." });

        var name = request.Name.Trim();

        if (await NameTaken(name, id))
            return BadRequest(new { message = "A garage with this name already exists." });

        garage.Name = name;
        garage.Location = request.Location.Trim();

        await _context.SaveChangesAsync();

        return Ok(new { message = "Garage updated." });
    }

    private async Task<bool> NameTaken(string name, int exceptId)
    {
        var lower = name.ToLower();
        return await _context.Garages.AnyAsync(g => g.Id != exceptId && g.Name.ToLower() == lower);
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var garage = await _context.Garages.FindAsync(id);

        if (garage == null)
            return NotFound(new { message = "Garage not found." });

        _context.Garages.Remove(garage);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return BadRequest(new { message = "This garage has repair records and cannot be deleted." });
        }

        return Ok(new { message = "Garage deleted." });
    }
}
