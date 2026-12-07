
using System.ComponentModel.DataAnnotations;

namespace MotoCare.Api.Models;

public class ServiceRequest
{
    public int Id { get; set; }

    [Required]
    public int MotorcycleId { get; set; }

    [Required]
    public int UserId { get; set; }

    [Required, StringLength(100)]
    public string ServiceType { get; set; } = string.Empty;

    [Required, StringLength(1000)]
    public string Description { get; set; } = string.Empty;

    public DateTime RequestDate { get; set; } = DateTime.UtcNow;

    [StringLength(30)]
    public string Status { get; set; } = "Pending";

    [StringLength(20)]
    public string? Priority { get; set; }

    [StringLength(1000)]
    public string? AdminNotes { get; set; }

    public User? User { get; set; }

    public Motorcycle? Motorcycle { get; set; }
}
