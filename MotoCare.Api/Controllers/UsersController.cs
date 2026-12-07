using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MotoCare.Api.Data;
using MotoCare.Api.Dtos;
using MotoCare.Api.Models;
using MotoCare.Api.Security;

namespace MotoCare.Api.Controllers;

[ApiController]
[Route("api/users")]
[Authorize(Roles = "Admin")]
public class UsersController : ControllerBase
{
    private static readonly string[] AllowedRoles = { "Mechanic", "Owner" };

    private readonly ApplicationDbContext _context;
    private readonly PasswordHasher<User> _hasher = new();

    public UsersController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(string? role)
    {
        var query = _context.Users.AsQueryable();

        if (!string.IsNullOrWhiteSpace(role))
            query = query.Where(u => u.Role == role);

        var users = await query
            .OrderBy(u => u.FullName)
            .Select(u => new { u.Id, u.FullName, u.Email, u.Role, u.CreatedAt })
            .ToListAsync();

        return Ok(users);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetOne(int id)
    {
        var user = await _context.Users.FindAsync(id);

        if (user == null)
            return NotFound(new { message = "User not found." });

        return Ok(new { user.Id, user.FullName, user.Email, user.Role, user.CreatedAt });
    }

    [HttpPost]
    public async Task<IActionResult> Create(CreateUserRequest request)
    {
        if (!AllowedRoles.Contains(request.Role))
            return BadRequest(new { message = "Role must be Mechanic or Owner." });

        var email = request.Email.Trim().ToLower();

        var passwordProblem = PasswordRules.Check(request.Password, email);
        if (passwordProblem != null)
            return BadRequest(new { message = passwordProblem });

        if (await _context.Users.AnyAsync(u => u.Email == email))
            return BadRequest(new { message = "This email is already registered." });

        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = email,
            Role = request.Role
        };
        user.PasswordHash = _hasher.HashPassword(user, request.Password);

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        return Ok(new { message = "User added.", user.Id });
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, UpdateUserRequest request)
    {
        var user = await _context.Users.FindAsync(id);

        if (user == null)
            return NotFound(new { message = "User not found." });

        if (user.Role == "Admin")
            return BadRequest(new { message = "Admin accounts cannot be changed here." });

        if (!AllowedRoles.Contains(request.Role))
            return BadRequest(new { message = "Role must be Mechanic or Owner." });

        var email = request.Email.Trim().ToLower();

        if (!string.IsNullOrWhiteSpace(request.NewPassword))
        {
            var passwordProblem = PasswordRules.Check(request.NewPassword, email);
            if (passwordProblem != null)
                return BadRequest(new { message = passwordProblem });
        }

        if (await _context.Users.AnyAsync(u => u.Email == email && u.Id != id))
            return BadRequest(new { message = "This email is already registered." });

        if (user.Role == "Owner" && request.Role != "Owner" && await _context.Motorcycles.AnyAsync(m => m.OwnerId == id))
            return BadRequest(new { message = "This owner still has motorcycles, so the role cannot be changed." });

        if (user.Role == "Mechanic" && request.Role != "Mechanic" && await _context.Repairs.AnyAsync(r => r.MechanicId == id))
            return BadRequest(new { message = "This mechanic has jobs, so the role cannot be changed." });

        user.FullName = request.FullName.Trim();
        user.Email = email;
        user.Role = request.Role;

        if (!string.IsNullOrWhiteSpace(request.NewPassword))
            user.PasswordHash = _hasher.HashPassword(user, request.NewPassword);

        await _context.SaveChangesAsync();

        return Ok(new { message = "User updated." });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var user = await _context.Users.FindAsync(id);

        if (user == null)
            return NotFound(new { message = "User not found." });

        if (user.Role == "Admin")
            return BadRequest(new { message = "Admin accounts cannot be deleted." });

        if (await _context.Motorcycles.AnyAsync(m => m.OwnerId == id))
            return BadRequest(new { message = "This user still owns motorcycles and cannot be deleted." });

        _context.Users.Remove(user);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return BadRequest(new { message = "This user has records in the system and cannot be deleted." });
        }

        return Ok(new { message = "User deleted." });
    }
}
