using Microsoft.EntityFrameworkCore;
using MotoCare.Api.Models;

namespace MotoCare.Api.Data;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<User> Users { get; set; }
    public DbSet<Motorcycle> Motorcycles { get; set; }
    public DbSet<ServiceRequest> ServiceRequests { get; set; }
    public DbSet<Repair> Repairs { get; set; }
    public DbSet<RepairPart> RepairParts { get; set; }
    public DbSet<SparePart> SpareParts { get; set; }
    public DbSet<Garage> Garages { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>()
            .HasIndex(u => u.Email)
            .IsUnique();

        // --- YOUR RULES (Member 4) ---
        modelBuilder.Entity<SparePart>()
            .HasIndex(p => p.Name)
            .IsUnique();

        modelBuilder.Entity<RepairPart>()
            .HasOne(r => r.SparePart)
            .WithMany()
            .HasForeignKey(r => r.SparePartId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<RepairPart>()
            .HasIndex(r => r.RepairId);

        // --- MEMBER 3'S RULES ---
        modelBuilder.Entity<Motorcycle>()
            .HasIndex(m => m.PlateNumber)
            .IsUnique();

        modelBuilder.Entity<Motorcycle>()
            .HasOne(m => m.Owner)
            .WithMany()
            .HasForeignKey(m => m.OwnerId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<ServiceRequest>()
            .HasOne(r => r.User)
            .WithMany()
            .HasForeignKey(r => r.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<ServiceRequest>()
            .HasOne(r => r.Motorcycle)
            .WithMany(m => m.ServiceRequests)
            .HasForeignKey(r => r.MotorcycleId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Repair>()
            .HasOne(r => r.ServiceRequest)
            .WithOne()
            .HasForeignKey<Repair>(r => r.ServiceRequestId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Repair>()
            .HasOne(r => r.Mechanic)
            .WithMany()
            .HasForeignKey(r => r.MechanicId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Repair>()
            .HasOne<Garage>()
            .WithMany()
            .HasForeignKey(r => r.GarageId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Repair>()
            .Property(r => r.LabourCost)
            .HasPrecision(18, 2);

        modelBuilder.Entity<RepairPart>()
            .HasOne(p => p.Repair)
            .WithMany()
            .HasForeignKey(p => p.RepairId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<RepairPart>()
            .HasOne(p => p.SparePart)
            .WithMany()
            .HasForeignKey(p => p.SparePartId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}


