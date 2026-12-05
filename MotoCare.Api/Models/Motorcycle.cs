
using System.ComponentModel.DataAnnotations;

namespace MotoCare.Api.Models;

public class Motorcycle
{
    public int Id { get; set; }

    [Required, StringLength(20)]
    public string PlateNumber { get; set; } = string.Empty;

    [Required, StringLength(100)]
    public string Model { get; set; } = string.Empty;

    [Range(1980, 2100)]
    public int Year { get; set; }

    [Required]
    public int OwnerId { get; set; }

    public User? Owner { get; set; }

    public ICollection<ServiceRequest> ServiceRequests { get; set; }
        = new List<ServiceRequest>();
}

