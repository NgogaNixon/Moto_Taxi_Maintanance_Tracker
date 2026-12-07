"""Fill an EMPTY MotoCare database with synthetic data through the real API.

Usage:
  python perf/seed.py --base https://localhost:7251 --admin-email admin@motocare.local --admin-password "..."

All people, plates and numbers are made up. Every account uses DEMO_PASSWORD below.
"""
import argparse
import json
import os
import random
from concurrent.futures import ThreadPoolExecutor

from common import Session

DEMO_PASSWORD = "Demo-Moto#2026x"
SERVICES = ["General maintenance", "Engine repair", "Brake repair", "Tyre replacement", "Electrical repair", "Oil change"]
PRIORITIES = ["Normal", "Normal", "Normal", "High", "Urgent"]
MODELS = ["TVS HLX 125", "Bajaj Boxer 150", "Honda CG 125", "Yamaha Crux", "Haojue HJ125"]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", default="https://localhost:7251")
    parser.add_argument("--admin-email", required=True)
    parser.add_argument("--admin-password", required=True)
    parser.add_argument("--owners", type=int, default=300)
    parser.add_argument("--bikes-per-owner", type=int, default=2)
    parser.add_argument("--requests-per-bike", type=int, default=5)
    parser.add_argument("--mechanics", type=int, default=20)
    parser.add_argument("--garages", type=int, default=10)
    parser.add_argument("--threads", type=int, default=8)
    args = parser.parse_args()
    random.seed(42)

    admin = Session(args.base)
    admin.login_admin(args.admin_email, args.admin_password)

    garages = []
    for i in range(args.garages):
        status, body, _ = admin.call("POST", "/api/garages", {"name": f"Demo Garage {i + 1:02d}", "location": f"Kigali, Sector {i + 1}"})
        garages.append(body["id"])

    parts = []
    for i in range(40):
        status, body, _ = admin.call("POST", "/api/spare-parts", {"name": f"Demo part {i + 1:02d}", "price": random.choice([1500, 3000, 5000, 7000, 12000]), "stock": 100000})
        parts.append(body["id"])

    mechanics = []
    for i in range(args.mechanics):
        email = f"mechanic{i + 1:02d}@demo.motocare"
        status, body, _ = admin.call("POST", "/api/users", {"fullName": f"Demo Mechanic {i + 1:02d}", "email": email, "password": DEMO_PASSWORD, "role": "Mechanic"})
        mechanics.append((body["id"], email))

    owners = []
    for i in range(args.owners):
        email = f"owner{i + 1:03d}@demo.motocare"
        admin.call("POST", "/api/users", {"fullName": f"Demo Owner {i + 1:03d}", "email": email, "password": DEMO_PASSWORD, "role": "Owner"})
        owners.append(email)
    print(f"Created {len(garages)} garages, {len(parts)} parts, {len(mechanics)} mechanics, {len(owners)} owners")

    def owner_work(index_email):
        index, email = index_email
        session = Session(args.base)
        session.login(email, DEMO_PASSWORD)
        ids = []
        for b in range(args.bikes_per_owner):
            plate = f"R{chr(65 + index % 26)}{chr(65 + (index // 26) % 26)}{index:03d}{chr(65 + b)}"
            status, body, _ = session.call("POST", "/api/motorcycles", {"plateNumber": plate, "model": random.choice(MODELS), "year": random.randint(2015, 2026)})
            for _ in range(args.requests_per_bike):
                status, req, _ = session.call("POST", "/api/requests", {
                    "motorcycleId": body["id"],
                    "serviceType": random.choice(SERVICES),
                    "description": "Synthetic request for load testing.",
                    "priority": random.choice(PRIORITIES)})
                ids.append(req["id"])
        return ids

    with ThreadPoolExecutor(args.threads) as pool:
        request_ids = [i for ids in pool.map(owner_work, enumerate(owners)) for i in ids]
    print(f"Created {len(request_ids)} service requests")

    random.shuffle(request_ids)
    to_assign = request_ids[: int(len(request_ids) * 0.80)]
    to_reject = request_ids[int(len(request_ids) * 0.80): int(len(request_ids) * 0.85)]

    def admin_work(chunk):
        session = Session(args.base)
        session.cookie = admin.cookie
        for request_id in chunk:
            mechanic_id = random.choice(mechanics)[0]
            session.call("PUT", f"/api/requests/{request_id}/assign", {"garageId": random.choice(garages), "mechanicId": mechanic_id})

    chunks = [to_assign[i::args.threads] for i in range(args.threads)]
    with ThreadPoolExecutor(args.threads) as pool:
        list(pool.map(admin_work, chunks))
    for request_id in to_reject:
        admin.call("PUT", f"/api/requests/{request_id}/reject", {"adminNotes": "Synthetic rejection."})
    print(f"Assigned {len(to_assign)}, rejected {len(to_reject)}, left {len(request_ids) - len(to_assign) - len(to_reject)} pending")

    def mechanic_work(mechanic):
        session = Session(args.base)
        session.login(mechanic[1], DEMO_PASSWORD)
        status, jobs, _ = session.call("GET", "/api/jobs")
        done = 0
        for job in jobs:
            roll = random.random()
            if roll < 0.85:
                for _ in range(random.randint(1, 3)):
                    session.call("POST", f"/api/repairs/{job['id']}/parts", {"sparePartId": random.choice(parts), "quantity": random.randint(1, 3)})
                session.call("PUT", f"/api/jobs/{job['id']}", {"labourCost": random.choice([3000, 5000, 8000, 12000]), "notes": "Synthetic work.", "complete": True, "nextServiceDate": None})
                done += 1
            elif roll < 0.93:
                session.call("PUT", f"/api/jobs/{job['id']}", {"labourCost": 4000, "notes": "Working on it.", "complete": False})
        return done

    with ThreadPoolExecutor(args.threads) as pool:
        completed = sum(pool.map(mechanic_work, mechanics))
    print(f"Completed {completed} jobs")

    summary = {"owners": len(owners), "motorcycles": len(owners) * args.bikes_per_owner, "requests": len(request_ids),
               "mechanics": len(mechanics), "garages": len(garages), "spareParts": len(parts), "completedJobs": completed,
               "demoPassword": "see DEMO_PASSWORD in perf/seed.py"}
    with open(os.path.join(os.path.dirname(__file__), "results", "dataset.json"), "w") as f:
        json.dump(summary, f, indent=2)
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
