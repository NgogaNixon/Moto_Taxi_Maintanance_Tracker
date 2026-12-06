using System.ComponentModel.DataAnnotations;

namespace MotoCare.Api.Dtos;

public class SparePartRequest
{
    [Required(ErrorMessage = "Please enter the part name."), StringLength(100)]
    public string Name { get; set; } = string.Empty;

    [Range(0, 100000000, ErrorMessage = "Price must be 0 or more.")]
    public decimal Price { get; set; }

    [Range(0, 100000, ErrorMessage = "Stock must be 0 or more.")]
    public int Stock { get; set; }
}
