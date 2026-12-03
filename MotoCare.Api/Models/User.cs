using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace MotoCare.Api.Models;

public class User
{
    public int Id { get; set; }

    [Required, StringLength(100)]
    public string FullName { get; set; } = string.Empty;

    [Required, StringLength(150)]
    public string Email { get; set; } = string.Empty;

    [Required, JsonIgnore]
    public string PasswordHash { get; set; } = string.Empty;

    [Required, StringLength(20)]
    public string Role { get; set; } = "Owner";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [JsonIgnore]
    public string? MfaSecret { get; set; }

    public bool MfaEnabled { get; set; }
}