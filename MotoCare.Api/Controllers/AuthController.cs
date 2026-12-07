using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using MotoCare.Api.Data;
using MotoCare.Api.Dtos;
using MotoCare.Api.Models;
using MotoCare.Api.Security;
using OtpNet;

namespace MotoCare.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly PasswordHasher<User> _hasher = new();
    private readonly ILogger<AuthController> _logger;

    public AuthController(ApplicationDbContext context, ILogger<AuthController> logger)
    {
        _context = context;
        _logger = logger;
    }

    [HttpPost("register")]
    [EnableRateLimiting("login")]
    public async Task<IActionResult> Register(RegisterRequest request)
    {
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
            Role = "Owner"
        };
        user.PasswordHash = _hasher.HashPassword(user, request.Password);

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Account created. You can log in now." });
    }

    [HttpPost("login")]
    [EnableRateLimiting("login")]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        var email = request.Email.Trim().ToLower();
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);

        if (user == null)
        {
            _logger.LogWarning("Failed login: unknown email.");
            return Unauthorized(new { message = "Wrong email or password." });
        }

        var result = _hasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);
        if (result == PasswordVerificationResult.Failed)
        {
            _logger.LogWarning("Failed login: wrong password for user {UserId}.", user.Id);
            return Unauthorized(new { message = "Wrong email or password." });
        }

        if (user.Role == "Admin")
        {
            var codeResult = await CheckAdminCode(user, request.Code);
            if (codeResult != null)
                return codeResult;
        }

        await SignInUser(user);

        return Ok(new { id = user.Id, fullName = user.FullName, role = user.Role });
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return Ok(new { message = "Logged out." });
    }

    [Authorize]
    [HttpGet("me")]
    public IActionResult Me()
    {
        return Ok(new
        {
            id = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!),
            fullName = User.Identity!.Name,
            role = User.FindFirstValue(ClaimTypes.Role)
        });
    }

    private async Task<IActionResult?> CheckAdminCode(User user, string? code)
    {
        if (string.IsNullOrEmpty(user.MfaSecret))
        {
            user.MfaSecret = Base32Encoding.ToString(KeyGeneration.GenerateRandomKey(20));
            await _context.SaveChangesAsync();
        }

        if (string.IsNullOrWhiteSpace(code))
        {
            if (user.MfaEnabled)
                return Ok(new { mfaRequired = true });

            var uri = $"otpauth://totp/MotoCare:{Uri.EscapeDataString(user.Email)}?secret={user.MfaSecret}&issuer=MotoCare";
            return Ok(new { mfaRequired = true, setupKey = user.MfaSecret, otpauthUri = uri });
        }

        var totp = new Totp(Base32Encoding.ToBytes(user.MfaSecret));
        if (!totp.VerifyTotp(code.Trim(), out _, VerificationWindow.RfcSpecifiedNetworkDelay))
        {
            _logger.LogWarning("Failed login: wrong MFA code for user {UserId}.", user.Id);
            return Unauthorized(new { message = "Wrong or expired code." });
        }

        if (!user.MfaEnabled)
        {
            user.MfaEnabled = true;
            await _context.SaveChangesAsync();
        }

        return null;
    }

    private async Task SignInUser(User user)
    {
        var claims = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.FullName),
            new Claim(ClaimTypes.Role, user.Role)
        };

        var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);

        await HttpContext.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            new ClaimsPrincipal(identity));
    }
}