<<<<<<< HEAD
﻿using System.ComponentModel.DataAnnotations.Schema;
=======
﻿
using System.ComponentModel.DataAnnotations.Schema;
>>>>>>> origin/repairs

namespace MotoCare.Api.Models;

public class RepairPart
{
    public int Id { get; set; }

    public int RepairId { get; set; }

    public int SparePartId { get; set; }

<<<<<<< HEAD
=======
    public Repair? Repair { get; set; }

>>>>>>> origin/repairs
    public SparePart? SparePart { get; set; }

    public int Quantity { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal UnitPrice { get; set; }
}
