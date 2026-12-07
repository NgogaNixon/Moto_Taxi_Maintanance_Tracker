<<<<<<< HEAD
﻿using System.ComponentModel.DataAnnotations;
=======
﻿
using System.ComponentModel.DataAnnotations;
>>>>>>> origin/repairs
using System.ComponentModel.DataAnnotations.Schema;

namespace MotoCare.Api.Models;

public class SparePart
{
    public const int LowStockLevel = 5;

    public int Id { get; set; }

    [Required, StringLength(100)]
    public string Name { get; set; } = string.Empty;

    [Column(TypeName = "decimal(18,2)")]
    public decimal Price { get; set; }

    public int Stock { get; set; }
}
