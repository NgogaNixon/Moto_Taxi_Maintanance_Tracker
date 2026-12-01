using System.ComponentModel.DataAnnotations;

namespace MotoCare.Api.Dtos;

public class MotorcycleRequest
{
    [Required, StringLength(20)]
    public string PlateNumber { get; set; } = string.Empty;

    [Required, StringLength(100)]
    public string Model { get; set; } = string.Empty;

    [Range(1980, 2100)]
    public int Year { get; set; }

    public int? OwnerId { get; set; }
}

public class GarageRequest
{
    [Required, StringLength(100)]
    public string Name { get; set; } = string.Empty;

    [Required, StringLength(150)]
    public string Location { get; set; } = string.Empty;
}

public class CreateUserRequest
{
    [Required, StringLength(100)]
    public string FullName { get; set; } = string.Empty;

    [Required, EmailAddress, StringLength(150)]
    public string Email { get; set; } = string.Empty;

    [Required, StringLength(100, MinimumLength = 8)]
    public string Password { get; set; } = string.Empty;

    [Required]
    public string Role { get; set; } = "Owner";
}

public class UpdateUserRequest
{
    [Required, StringLength(100)]
    public string FullName { get; set; } = string.Empty;

    [Required, EmailAddress, StringLength(150)]
    public string Email { get; set; } = string.Empty;

    [StringLength(100, MinimumLength = 8)]
    public string? NewPassword { get; set; }

    [Required]
    public string Role { get; set; } = "Owner";
}
