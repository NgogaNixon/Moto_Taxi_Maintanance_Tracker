
using Microsoft.EntityFrameworkCore;
using MotoCare.Api.Data;

namespace MotoCare.Api.Services;

public class RepairCostRow
{
    public int RepairId { get; set; }
    public int MotorcycleId { get; set; }
    public string Plate { get; set; } = string.Empty;
    public int OwnerId { get; set; }
    public string OwnerName { get; set; } = string.Empty;
    public string ServiceType { get; set; } = string.Empty;
    public DateTime? CompletedAt { get; set; }
    public DateTime? NextServiceDate { get; set; }
    public decimal Labour { get; set; }
    public decimal Parts { get; set; }
    public decimal Total => Labour + Parts;
}

public static class RepairCosts
{
    public static async Task<List<RepairCostRow>> LoadAsync(
        ApplicationDbContext context,
        int? ownerId = null)
    {
        var repairs = await (
            from repair in context.Repairs
            join request in context.ServiceRequests
                on repair.ServiceRequestId equals request.Id
            join motorcycle in context.Motorcycles
                on request.MotorcycleId equals motorcycle.Id
            join owner in context.Users
                on request.UserId equals owner.Id
            where ownerId == null || request.UserId == ownerId.Value
            select new
            {
                RepairId = repair.Id,
                MotorcycleId = motorcycle.Id,
                Plate = motorcycle.PlateNumber,
                OwnerId = owner.Id,
                OwnerName = owner.FullName,
                ServiceType = request.ServiceType,
                CompletedAt = repair.CompletedAt,
                NextServiceDate = repair.NextServiceDate,
                Labour = repair.LabourCost
            })
            .AsNoTracking()
            .ToListAsync();

        var partsTotals = await PartsTotalsAsync(
            context,
            ownerId == null ? null : repairs.Select(r => r.RepairId).ToList());

        return repairs.Select(r => new RepairCostRow
        {
            RepairId = r.RepairId,
            MotorcycleId = r.MotorcycleId,
            Plate = r.Plate,
            OwnerId = r.OwnerId,
            OwnerName = r.OwnerName,
            ServiceType = r.ServiceType,
            CompletedAt = r.CompletedAt,
            NextServiceDate = r.NextServiceDate,
            Labour = r.Labour,
            Parts = partsTotals.GetValueOrDefault(r.RepairId)
        }).ToList();
    }

    public static async Task<Dictionary<int, decimal>> PartsTotalsAsync(
        ApplicationDbContext context,
        List<int>? repairIds = null)
    {
        var parts = context.RepairParts.AsQueryable();

        if (repairIds != null)
            parts = parts.Where(p => repairIds.Contains(p.RepairId));

        return await parts
            .GroupBy(p => p.RepairId)
            .Select(g => new
            {
                RepairId = g.Key,
                Total = g.Sum(p => p.Quantity * p.UnitPrice)
            })
            .ToDictionaryAsync(x => x.RepairId, x => x.Total);
    }
}
