using Microsoft.AspNetCore.Identity;
using MotoCare.Api.Models;

namespace MotoCare.Api.Data;

public static class DemoData
{
    public const string Password = "Demo-Moto#2026x";

    public static void Add(ApplicationDbContext db)
    {
        if (db.Garages.Any())
            return;

        var garages = new List<Garage>
        {
            new Garage { Name = "Nyabugogo Moto Garage", Location = "Nyabugogo, Kigali" },
            new Garage { Name = "Remera Fast Repair", Location = "Remera, Kigali" },
            new Garage { Name = "Kicukiro Moto Care", Location = "Kicukiro Centre, Kigali" }
        };
        db.Garages.AddRange(garages);

        var parts = new List<SparePart>
        {
            new SparePart { Name = "Engine oil 1L", Price = 6500, Stock = 40 },
            new SparePart { Name = "Brake pads", Price = 8000, Stock = 25 },
            new SparePart { Name = "Spark plug", Price = 3000, Stock = 60 },
            new SparePart { Name = "Chain set", Price = 25000, Stock = 10 },
            new SparePart { Name = "Front tyre", Price = 30000, Stock = 8 },
            new SparePart { Name = "Rear tyre", Price = 35000, Stock = 4 },
            new SparePart { Name = "Air filter", Price = 5000, Stock = 30 },
            new SparePart { Name = "Clutch cable", Price = 4500, Stock = 3 },
            new SparePart { Name = "Headlight bulb", Price = 2500, Stock = 50 },
            new SparePart { Name = "Battery 12V", Price = 28000, Stock = 6 }
        };
        db.SpareParts.AddRange(parts);

        var mechanics = new List<User>
        {
            NewUser("Jean Bosco Habimana", "mechanic1@demo.motocare", "Mechanic"),
            NewUser("Eric Niyonzima", "mechanic2@demo.motocare", "Mechanic"),
            NewUser("Claude Mugisha", "mechanic3@demo.motocare", "Mechanic")
        };

        var owners = new List<User>
        {
            NewUser("Patrick Uwimana", "owner1@demo.motocare", "Owner"),
            NewUser("Diane Mukamana", "owner2@demo.motocare", "Owner"),
            NewUser("Olivier Nshimiyimana", "owner3@demo.motocare", "Owner"),
            NewUser("Alice Uwase", "owner4@demo.motocare", "Owner"),
            NewUser("Samuel Hakizimana", "owner5@demo.motocare", "Owner"),
            NewUser("Grace Ingabire", "owner6@demo.motocare", "Owner")
        };
        db.Users.AddRange(mechanics);
        db.Users.AddRange(owners);
        db.SaveChanges();

        var models = new[] { "TVS HLX 125", "Bajaj Boxer 150", "Honda CG 125", "Yamaha Crux", "Haojue HJ125" };
        var motorcycles = new List<Motorcycle>();
        for (int i = 0; i < owners.Count; i++)
        {
            motorcycles.Add(new Motorcycle { PlateNumber = $"RA{(char)('A' + i)}{100 + i * 7}B", Model = models[i % models.Length], Year = 2018 + i, OwnerId = owners[i].Id });
            motorcycles.Add(new Motorcycle { PlateNumber = $"RB{(char)('C' + i)}{450 + i * 11}A", Model = models[(i + 2) % models.Length], Year = 2020 + i % 5, OwnerId = owners[i].Id });
        }
        db.Motorcycles.AddRange(motorcycles);
        db.SaveChanges();

        var services = new[] { "Oil change", "Brake repair", "Engine repair", "Tyre replacement", "Electrical repair", "General maintenance" };
        var priorities = new[] { "Normal", "Normal", "High", "Urgent" };
        var statuses = new[] { "Completed", "Completed", "Completed", "In progress", "Assigned", "Pending", "Pending", "Rejected" };

        var random = new Random(7);
        for (int i = 0; i < 32; i++)
        {
            var motorcycle = motorcycles[i % motorcycles.Count];
            var status = statuses[i % statuses.Length];
            var service = services[i % services.Length];
            var requestDate = DateTime.UtcNow.AddDays(-60 + i * 2).AddHours(random.Next(8, 17));

            var request = new ServiceRequest
            {
                MotorcycleId = motorcycle.Id,
                UserId = motorcycle.OwnerId,
                ServiceType = service,
                Description = $"{service} needed for {motorcycle.PlateNumber}.",
                RequestDate = requestDate,
                Status = status,
                Priority = priorities[i % priorities.Length],
                AdminNotes = status == "Rejected" ? "Please bring the motorcycle to the garage first for checking." : null
            };
            db.ServiceRequests.Add(request);
            db.SaveChanges();

            if (status == "Pending" || status == "Rejected")
                continue;

            var repair = new Repair
            {
                ServiceRequestId = request.Id,
                MechanicId = mechanics[i % mechanics.Count].Id,
                GarageId = garages[i % garages.Count].Id,
                LabourCost = status == "Assigned" ? 0 : 3000 + random.Next(0, 6) * 1000,
                Notes = status == "Completed" ? "Work done and tested." : status == "In progress" ? "Waiting for parts." : null,
                CompletedAt = status == "Completed" ? requestDate.AddDays(1) : null,
                NextServiceDate = status == "Completed" ? requestDate.AddDays(90) : null
            };
            db.Repairs.Add(repair);
            db.SaveChanges();

            if (status == "Assigned")
                continue;

            for (int p = 0; p < 1 + i % 3; p++)
            {
                var part = parts[(i + p * 3) % parts.Count];
                db.RepairParts.Add(new RepairPart { RepairId = repair.Id, SparePartId = part.Id, Quantity = 1 + p, UnitPrice = part.Price });
            }
            db.SaveChanges();
        }
    }

    private static User NewUser(string name, string email, string role)
    {
        var user = new User { FullName = name, Email = email, Role = role };
        user.PasswordHash = new PasswordHasher<User>().HashPassword(user, Password);
        return user;
    }
}
