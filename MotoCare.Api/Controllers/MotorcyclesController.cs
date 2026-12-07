
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MotoCare.Api.Data;
using MotoCare.Api.Dtos;
using MotoCare.Api.Models;

namespace MotoCare.Api.Controllers;

[ApiController]
[Route("api/motorcycles")]
[Authorize]
public class MotorcyclesController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public MotorcyclesController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(string? plate)
    {
        var query = _context.Motorcycles
            .Include(m => m.Owner)
            .AsQueryable();

        if (IsOwner())
            query = query.Where(m => m.OwnerId == CurrentUserId());

        if (!string.IsNullOrWhiteSpace(plate))
        {
            var search = CleanPlate(plate);
            query = query.Where(m => m.PlateNumber.Contains(search));
        }

        var motorcycles = await query
            .OrderByDescending(m => m.Id)
            .Select(m => new
            {
                m.Id,
                m.PlateNumber,
                m.Model,
                m.Year,
                m.OwnerId,
                OwnerName = m.Owner!.FullName
            })
            .ToListAsync();

        return Ok(motorcycles);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetOne(int id)
    {
        var motorcycle = await _context.Motorcycles
            .Include(m => m.Owner)
            .FirstOrDefaultAsync(m => m.Id == id);

        if (motorcycle == null || !CanSee(motorcycle))
            return NotFound(new { message = "Motorcycle not found." });

        return Ok(new
        {
            motorcycle.Id,
            motorcycle.PlateNumber,
            motorcycle.Model,
            motorcycle.Year,
            motorcycle.OwnerId,
            OwnerName = motorcycle.Owner!.FullName
        });
    }

    [HttpPost]
    [Authorize(Roles = "Admin,Owner")]
    public async Task<IActionResult> Create(MotorcycleRequest request)
    {
        if (request.Year > DateTime.UtcNow.Year + 1)
            return BadRequest(new { message = "Year cannot be in the future." });

        var plate = CleanPlate(request.PlateNumber);

        if (await _context.Motorcycles.AnyAsync(m => m.PlateNumber == plate))
            return BadRequest(new { message = "A motorcycle with this plate number already exists." });

        var ownerId = IsOwner() ? CurrentUserId() : request.OwnerId;

        if (ownerId == null || !await IsOwnerAccount(ownerId.Value))
            return BadRequest(new { message = "Please choose a valid owner." });

        var motorcycle = new Motorcycle
        {
            PlateNumber = plate,
            Model = request.Model.Trim(),
            Year = request.Year,
            OwnerId = ownerId.Value
        };

        _context.Motorcycles.Add(motorcycle);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Motorcycle added.", motorcycle.Id });
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin,Owner")]
    public async Task<IActionResult> Update(int id, MotorcycleRequest request)
    {
        var motorcycle = await _context.Motorcycles.FindAsync(id);

        if (motorcycle == null || !CanSee(motorcycle))
            return NotFound(new { message = "Motorcycle not found." });

        if (request.Year > DateTime.UtcNow.Year + 1)
            return BadRequest(new { message = "Year cannot be in the future." });

        var plate = CleanPlate(request.PlateNumber);

        if (await _context.Motorcycles.AnyAsync(m => m.PlateNumber == plate && m.Id != id))
            return BadRequest(new { message = "A motorcycle with this plate number already exists." });

        if (!IsOwner())
        {
            if (request.OwnerId == null || !await IsOwnerAccount(request.OwnerId.Value))
                return BadRequest(new { message = "Please choose a valid owner." });

            motorcycle.OwnerId = request.OwnerId.Value;
        }

        motorcycle.PlateNumber = plate;
        motorcycle.Model = request.Model.Trim();
        motorcycle.Year = request.Year;

        await _context.SaveChangesAsync();

        return Ok(new { message = "Motorcycle updated." });
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin,Owner")]
    public async Task<IActionResult> Delete(int id)
    {
        var motorcycle = await _context.Motorcycles.FindAsync(id);

        if (motorcycle == null || !CanSee(motorcycle))
            return NotFound(new { message = "Motorcycle not found." });

        _context.Motorcycles.Remove(motorcycle);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return BadRequest(new { message = "This motorcycle has service records and cannot be deleted." });
        }

        return Ok(new { message = "Motorcycle deleted." });
    }

    private int CurrentUserId()
    {
        return int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    }

    private bool IsOwner()
    {
        return User.IsInRole("Owner");
    }

    private bool CanSee(Motorcycle motorcycle)
    {
        return !IsOwner() || motorcycle.OwnerId == CurrentUserId();
    }

    private async Task<bool> IsOwnerAccount(int userId)
    {
        return await _context.Users.AnyAsync(u => u.Id == userId && u.Role == "Owner");
    }

    private static string CleanPlate(string plate)
    {
        return plate.Replace(" ", "").Trim().ToUpper();
    }
}
