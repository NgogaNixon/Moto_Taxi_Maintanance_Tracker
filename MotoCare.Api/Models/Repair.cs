using System.ComponentModel.DataAnnotations;

namespace MotoCare.Api.Models;

public class Repair
{
    public int Id { get; set; }

    [Required]
    public int ServiceRequestId { get; set; }

    [Required]
    public int MechanicId { get; set; }

    [Required]
    public int GarageId { get; set; }

    [StringLength(1000)]
    public string? Notes { get; set; }

    [Range(0, 999999999)]
    public decimal LabourCost { get; set; }

    public DateTime? CompletedAt { get; set; }

    public DateTime? NextServiceDate { get; set; }

    public ServiceRequest? ServiceRequest { get; set; }

    public User? Mechanic { get; set; }
}


