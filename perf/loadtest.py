"""Load test for the main MotoCare workflow reads.

Usage:
  python perf/loadtest.py --label before --admin-email admin@motocare.local --admin-password "..."

Each virtual user logs in once (owners, mechanics or the admin), then sends requests
from the mix below for --duration seconds. Results go to perf/results/<label>.json.
"""
import argparse
import json
import os
import platform
import random
import threading
import time
from datetime import datetime, timezone

from common import Session
from seed import DEMO_PASSWORD

# (name, role, weight, path)
MIX = [
    ("owner repair costs", "owner", 30, "/api/my-repairs"),
    ("owner requests", "owner", 20, "/api/requests"),
    ("mechanic jobs", "mechanic", 20, "/api/jobs"),
    ("admin requests page", "admin", 15, "ADMIN_REQUESTS"),
    ("admin plate search", "admin", 10, "/api/motorcycles?plate=RA"),
    ("garages", "owner", 5, "/api/garages"),
]


def percentile(values, p):
    if not values:
        return 0.0
    values = sorted(values)
    k = (len(values) - 1) * p / 100
    low = int(k)
    high = min(low + 1, len(values) - 1)
    return values[low] + (values[high] - values[low]) * (k - low)


def summarize(samples, seconds):
    latencies = [s[1] for s in samples]
    errors = sum(1 for s in samples if s[2] >= 400)
    return {
        "requests": len(samples),
        "rps": round(len(samples) / seconds, 1),
        "errorRate": round(errors / len(samples), 4) if samples else 0,
        "p50ms": round(percentile(latencies, 50), 1),
        "p95ms": round(percentile(latencies, 95), 1),
        "p99ms": round(percentile(latencies, 99), 1),
        "avgKB": round(sum(s[3] for s in samples) / len(samples) / 1024, 1) if samples else 0,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", default="https://localhost:7251")
    parser.add_argument("--admin-email", required=True)
    parser.add_argument("--admin-password", required=True)
    parser.add_argument("--label", required=True)
    parser.add_argument("--users", type=int, default=20)
    parser.add_argument("--duration", type=int, default=60)
    parser.add_argument("--warmup", type=int, default=10)
    parser.add_argument("--admin-requests", default="/api/requests",
                        help="what the admin requests page calls, e.g. /api/requests?status=Pending")
    args = parser.parse_args()
    random.seed(7)

    admin = Session(args.base)
    admin.login_admin(args.admin_email, args.admin_password)
    status, users, _ = admin.call("GET", "/api/users")
    owners = [u["email"] for u in users if u["role"] == "Owner"]
    mechanics = [u["email"] for u in users if u["role"] == "Mechanic"]

    names = [m[0] for m in MIX]
    weights = [m[2] for m in MIX]
    samples = []
    lock = threading.Lock()
    start_at = time.time() + 2
    measure_from = start_at + args.warmup
    stop_at = measure_from + args.duration

    def worker(n):
        sessions = {"admin": Session(args.base), "owner": Session(args.base), "mechanic": Session(args.base)}
        sessions["admin"].cookie = admin.cookie
        sessions["owner"].login(owners[n % len(owners)], DEMO_PASSWORD)
        sessions["mechanic"].login(mechanics[n % len(mechanics)], DEMO_PASSWORD)
        rnd = random.Random(n)
        while time.time() < start_at:
            time.sleep(0.01)
        local = []
        while time.time() < stop_at:
            name = rnd.choices(names, weights)[0]
            _, role, _, path = MIX[names.index(name)]
            if path == "ADMIN_REQUESTS":
                path = args.admin_requests
            started = time.time()
            t0 = time.perf_counter()
            code, _, size = sessions[role].call("GET", path)
            elapsed = (time.perf_counter() - t0) * 1000
            if started >= measure_from:
                local.append((name, elapsed, code, size))
        with lock:
            samples.extend(local)

    threads = [threading.Thread(target=worker, args=(i,)) for i in range(args.users)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()

    result = {
        "label": args.label,
        "time": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "environment": {
            "machine": platform.platform(),
            "cpus": os.cpu_count(),
            "python": platform.python_version(),
            "api": args.base,
        },
        "dataset": json.load(open(os.path.join(os.path.dirname(__file__), "results", "dataset.json"))),
        "settings": {"virtualUsers": args.users, "durationSeconds": args.duration, "warmupSeconds": args.warmup,
                     "adminRequestsCall": args.admin_requests,
                     "mix": {m[0]: f"{m[2]}% {m[3] if m[3] != 'ADMIN_REQUESTS' else args.admin_requests}" for m in MIX}},
        "overall": summarize(samples, args.duration),
        "byEndpoint": {name: summarize([s for s in samples if s[0] == name], args.duration) for name in names},
    }

    path = os.path.join(os.path.dirname(__file__), "results", f"{args.label}.json")
    with open(path, "w") as f:
        json.dump(result, f, indent=2)

    print(f"{'endpoint':<22}{'requests':>9}{'rps':>8}{'p50 ms':>9}{'p95 ms':>9}{'errors':>8}{'avg KB':>9}")
    for name, row in list(result["byEndpoint"].items()) + [("OVERALL", result["overall"])]:
        print(f"{name:<22}{row['requests']:>9}{row['rps']:>8}{row['p50ms']:>9}{row['p95ms']:>9}{row['errorRate']:>8}{row['avgKB']:>9}")
    print(f"Saved {path}")


if __name__ == "__main__":
    main()
