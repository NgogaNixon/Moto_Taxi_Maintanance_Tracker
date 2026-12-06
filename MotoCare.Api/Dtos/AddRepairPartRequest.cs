using System.ComponentModel.DataAnnotations;

namespace MotoCare.Api.Dtos;

public class AddRepairPartRequest
{
    [Range(1, int.MaxValue, ErrorMessage = "Please choose a spare part.")]
    public int SparePartId { get; set; }

    [Range(1, 1000, ErrorMessage = "Quantity must be at least 1.")]
    public int Quantity { get; set; }
}

