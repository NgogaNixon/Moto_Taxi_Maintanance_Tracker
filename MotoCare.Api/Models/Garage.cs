
using System.ComponentModel.DataAnnotations;

namespace MotoCare.Api.Models;

public class Garage
{
    public int Id { get; set; }

    [Required, StringLength(150)]
    public string Name { get; set; } = string.Empty;
}

