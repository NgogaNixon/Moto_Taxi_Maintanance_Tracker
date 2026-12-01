using Microsoft.EntityFrameworkCore;
using MotoCare.Api.Models;

namespace MotoCare.Api.Data;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
    {
    }

    public DbSet<User> Users { get; set; }
    public DbSet<Motorcycle> Motorcycles { get; set; }
    public DbSet<Garage> Garages { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>()
            .HasIndex(u => u.Email)
            .IsUnique();

        modelBuilder.Entity<Motorcycle>()
            .HasIndex(m => m.PlateNumber)
            .IsUnique();

        modelBuilder.Entity<Motorcycle>()
            .HasOne(m => m.Owner)
            .WithMany()
            .HasForeignKey(m => m.OwnerId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
