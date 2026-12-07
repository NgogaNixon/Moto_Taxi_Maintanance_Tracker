using Microsoft.EntityFrameworkCore;
using MotoCare.Api.Models;

namespace MotoCare.Api.Data;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
    {
    }

    public DbSet<User> Users { get; set; }

    public DbSet<SparePart> SpareParts { get; set; }
    public DbSet<RepairPart> RepairParts { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {

        modelBuilder.Entity<User>()
            .HasIndex(u => u.Email)
            .IsUnique();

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

        //
        modelBuilder.Entity<RepairPart>()
            .HasOne<Repair>()
            .WithMany()
            .HasForeignKey(r => r.RepairId)
            .OnDelete(DeleteBehavior.Restrict);
    }




}


