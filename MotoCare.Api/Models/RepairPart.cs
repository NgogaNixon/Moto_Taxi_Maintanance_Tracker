using System.ComponentModel.DataAnnotations.Schema;

namespace MotoCare.Api.Models;

public class RepairPart
{
    public int Id { get; set; }

    public int RepairId { get; set; }

    public int SparePartId { get; set; }

    public Repair? Repair { get; set; }

    public SparePart? SparePart { get; set; }

    public int Quantity { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal UnitPrice { get; set; }
}

