# MotoCare: technical report

## 1. Problem

Moto-taxi owners in Kigali keep their maintenance history on paper or in their heads. They forget
services, cannot tell what a repair really cost, and garages have no shared record of a bike.
MotoCare keeps every motorcycle, service request, repair, spare part and cost in one place.

**Main workflow (end to end):** an owner registers a motorcycle and requests a service, the admin
assigns the request to a garage and a mechanic, the mechanic records the parts used and the labour,
then marks the job completed. Stock goes down automatically and the owner sees the total cost and the
next service date.

**Domain rules** (checked by the API, not only the page):

- A plate number is unique, ignoring spaces and capitals (`rad 123 a` = `RAD123A`).
- A garage name is unique.
- Only a pending request can be assigned or rejected; a rejection needs a note for the owner.
- A mechanic cannot use more parts than are in stock.
- A completed job cannot be changed, and its parts cannot be added or removed.
- The next service date must be after today.
- Total repair cost = labour + sum of (quantity × unit price at the time the part was used).

**Access levels:** Admin (with MFA), Mechanic and Owner, plus ownership rules: an owner only
sees their own motorcycles, requests and costs, and a mechanic only sees jobs assigned to them.

## 2. Architecture

```mermaid
flowchart LR
    B[Browser: React + Vite] -- "/api (HTTPS, cookie)" --> A[ASP.NET Core 8 Web API]
    A -- EF Core 8 --> D[(SQL Server)]
    G[GitHub Actions] -- build, test --> A
    G -- deploy hook --> R[Render]
```

| Part | Folder | Role |
|---|---|---|
| Website | `motocare-web` | React 19 pages per role, calls the API with `fetch`, no business rules trusted on the client |
| API | `MotoCare.Api` | Controllers per area, one `ApplicationDbContext`, rules and access checks |
| Tests | `MotoCare.Tests` | xUnit + `WebApplicationFactory`, real API in memory, throwaway database |
| Load test | `perf` | Python scripts: synthetic data, load test, results |
| Pipeline | `.github/workflows/ci.yml` | Build, test, lint, build website, deploy on `main` |

API areas: `auth`, `motorcycles`, `garages`, `users` (admin), `requests` (owner + admin),
`jobs` (mechanic), `repairs/{id}/parts` (mechanic), `spare-parts`, `my-repairs` (owner), `reports`
(admin), `health`. Full list in `docs/openapi.json`.

## 3. Data model

```mermaid
erDiagram
    User ||--o{ Motorcycle : owns
    User ||--o{ ServiceRequest : sends
    Motorcycle ||--o{ ServiceRequest : "is for"
    ServiceRequest ||--o| Repair : "becomes"
    Garage ||--o{ Repair : "done at"
    User ||--o{ Repair : "mechanic"
    Repair ||--o{ RepairPart : uses
    SparePart ||--o{ RepairPart : "used as"
```

| Table | Key fields | Rules in the database |
|---|---|---|
| Users | Email, Role, PasswordHash, MfaSecret, MfaEnabled | Unique email |
| Motorcycles | PlateNumber, Model, Year, OwnerId | Unique plate; owner cannot be deleted while they own bikes |
| Garages | Name, Location | Cannot be deleted while it has repairs |
| ServiceRequests | MotorcycleId, UserId, ServiceType, Status, Priority, AdminNotes | Status: Pending → Assigned → In progress → Completed, or Rejected |
| Repairs | ServiceRequestId (unique), GarageId, MechanicId, LabourCost, CompletedAt, NextServiceDate | One repair per request |
| SpareParts | Name (unique), Price, Stock | Cannot be deleted once used |
| RepairParts | RepairId, SparePartId, Quantity, UnitPrice | Price is copied when used, so old repairs keep their cost |

All foreign keys use `Restrict`, so history is never deleted by accident.

## 4. Security: risks and controls

| Risk | Control | How it is verified |
|---|---|---|
| Someone uses the API without logging in | ASP.NET Core cookie authentication; `[Authorize]` on every controller; API returns 401 instead of redirecting | `Protected_endpoints_reject_requests_without_login` |
| Stolen admin password | Admin login needs a TOTP code from an authenticator app (Otp.NET). Password alone gives `mfaRequired` and **no** session cookie | `Admin_password_alone_does_not_sign_in`, `Admin_wrong_code_is_rejected_and_right_code_signs_in` |
| A user does something their role should not | Role policies on the server (`[Authorize(Roles = ...)]`) | `Owner_and_mechanic_cannot_use_admin_endpoints` |
| An owner reads or changes another owner's data | Every query filters by the logged-in user id; other people's records return 404 | `Owner_cannot_see_or_change_another_owners_motorcycle` |
| Password guessing | Rate limit: 10 login/register attempts per minute per IP (configurable), then 429 | `Too_many_login_attempts_are_blocked` |
| Huge requests | Request body limited to 64 KB; string lengths limited on every input (password 100, code 10, notes 1000) | `Invalid_input_gets_a_clear_error_without_internal_details` |
| Weak passwords | 12+ characters, upper and lower case, number, symbol, no common words, not the email name. Same rules on register and on admin-created users | `Weak_password_is_refused_when_admin_creates_a_user` |
| Passwords leaked from the database | Stored only as salted hashes (`PasswordHasher`) | Code review: `PasswordHash` is `[JsonIgnore]`, never returned |
| Error messages reveal internals | A global exception handler returns `{ "message": "Something went wrong..." }`; the stack trace only goes to the server log | Test checks there is no `Exception` text in error responses |
| SQL injection | EF Core LINQ only, no raw SQL | Code review |
| Session stays open on a shared phone | HttpOnly cookie, 30-minute sliding expiry, idle logout in the website, logout clears the website's cached data | `Logout_ends_the_session` |
| Secrets in Git | No secret in the repository: admin account from user secrets / environment variables, LocalDB uses Windows login, CI creates a random database password per run | Review of `appsettings.json` and `ci.yml` |
| Hard to investigate attacks | Failed logins and wrong MFA codes are logged with the user id only, never the password or code | Server log |

**Frontend security:** the website only shows menu items and routes for the user's role, but this is
for convenience only: the tests call the API directly (no website) and prove the API refuses.

## 5. Performance

### Workload and baseline

- **Dataset** (synthetic, created through the API by `perf/seed.py`): 300 owners, 600 motorcycles,
  3,000 service requests (450 pending, 2,025 completed, 150 rejected), 20 mechanics, 10 garages,
  40 spare parts, about 4,000 parts-used rows.
- **Load** (`perf/loadtest.py`): 20 virtual users, 10 s warm-up, then 60 s measured. Each user is
  logged in as an owner, a mechanic and the admin, and picks requests from this mix:
  owner repair costs 30%, owner requests 20%, mechanic jobs 20%, admin requests page 15%,
  admin plate search 10%, garages 5%.
- **Environment:** laptop with Windows 11, Intel Core i5-8350U (4 cores / 8 threads),
  SQL Server LocalDB, API in Release mode on the same machine, logging at Warning level.
  Load generator and API share the machine, so absolute numbers are lower than on a server.

### Bottleneck found

Baseline result (`perf/results/baseline.json`): overall **p95 780 ms**. One line stands out:

| Endpoint | p50 | p95 | Avg response |
|---|---|---|---|
| admin requests page | 750 ms | **935 ms** | **1,054 KB** |
| mechanic jobs | 73 ms | 140 ms | 41 KB |
| owner repair costs | 46 ms | 90 ms | 2.4 KB |

The admin's Service requests page downloaded **every request ever made** (3,000 rows with owner,
garage and mechanic names) and filtered them in the browser, only to show the 450 pending ones.
The server spent its CPU serialising 1 MB of JSON per call, which also slowed every other user.
A second, smaller issue: repair costs and the mechanic's jobs summed the parts of **all** repairs in
the database on every call, not only the repairs being shown.

### Changes

1. New endpoint `GET /api/requests/admin?status=Pending&page=1`: the database filters by status and
   returns 50 rows per page, plus the count per status (for the tab labels) in the same response.
   The page loads one tab at a time and has a "Show more" button.
2. `RepairCosts.PartsTotalsAsync` now only sums the parts of the repairs being returned
   (`WHERE RepairId IN (...)`) for owner costs and mechanic jobs. Admin reports still use all rows.

### Before and after (same machine, same data, same settings)

| Endpoint | p50 before | p95 before | req/s before | errors before | KB before | p50 after | p95 after | req/s after | errors after | KB after |
|---|---|---|---|---|---|---|---|---|---|---|
| owner repair costs | 46.4 | 89.8 | 39.6 | 0.0% | 2.4 | 25.3 | 42.1 | 180.8 | 0.0% | 2.4 |
| owner requests | 12.9 | 62.0 | 26.9 | 0.0% | 3.5 | 14.3 | 22.5 | 122.0 | 0.0% | 3.5 |
| mechanic jobs | 73.2 | 139.5 | 26.0 | 0.0% | 41.4 | 54.0 | 82.9 | 120.0 | 0.0% | 41.1 |
| admin requests page | 749.9 | 934.9 | 19.4 | 0.0% | 1054.2 | 54.4 | 84.3 | 88.7 | 0.0% | 15.9 |
| admin plate search | 15.4 | 62.4 | 13.6 | 0.0% | 2.9 | 15.3 | 25.3 | 60.3 | 0.0% | 2.9 |
| garages | 10.9 | 55.3 | 7.3 | 0.0% | 0.6 | 12.2 | 20.8 | 30.7 | 0.0% | 0.6 |
| **overall** | **47.5** | **780.1** | **132.8** | **0.0%** | 164.3 | **25.6** | **71.4** | **602.5** | **0.0%** | 12.3 |

Times in milliseconds. Files: `perf/results/baseline.json`, `perf/results/after.json`.

**Browser (frontend) measurement** (`perf/results/frontend-comparison.json`): production build, the
admin opens Service requests, time from navigation until the first request card is on the page,
median of 7 runs:

| | Before | After |
|---|---|---|
| Time until the list shows | 175 ms | 62 ms |
| API response size | 1,054 KB | 16 KB |
| Cards rendered | 450 | 50 |
| Page elements | 5,870 | 672 |

### Explanation, limits and trade-offs

- The admin page went from 935 ms to 84 ms at p95 because it now moves 16 KB instead of 1 MB.
  Overall throughput rose 4.5× because the server is no longer busy serialising those large
  responses, so the **other endpoints also got faster even though their code did not change**
  (owner requests, plate search, garages). Part of the gain for owner costs and mechanic jobs comes
  from the same freed CPU, not only from change 2.
- The "admin requests page" line compares the same user action (opening the page), but the call is
  different before (`/api/requests`) and after (`/api/requests/admin?status=Pending`).
- Load generator, API and database ran on one laptop; results on a real server will differ, but the
  comparison is fair because both runs used identical conditions.
- Trade-off: the admin now sees 50 requests at a time and needs "Show more" or the tabs to see
  others, and each tab switch is a new request (small and fast).
- If data grows 10×, the old page would grow 10× (about 10 MB per load); the new page stays at
  50 rows. The per-status count query grows with the table; an index on `ServiceRequests.Status`
  would be the next step. Mechanic jobs still returns all of a mechanic's jobs and would need paging
  at much larger sizes.
- **Access control still holds** after the change: `GET /api/requests/admin` is Admin-only (tests
  `Owner_and_mechanic_cannot_use_admin_endpoints` and `Admin_list_is_filtered_by_status_and_paged`),
  and owner costs still only count the owner's own parts (`Owner_repair_costs_only_count_their_own_parts`).
  All 24 tests pass.

### How to reproduce

1. Start the API on an empty database with a high login limit (see README, "Demo accounts").
2. `python perf/seed.py --admin-email ... --admin-password ...`
3. `python perf/loadtest.py --label before --admin-requests /api/requests --admin-email ... --admin-password ...`
4. `python perf/loadtest.py --label after --admin-requests "/api/requests/admin?status=Pending" --admin-email ... --admin-password ...`

## 6. Deployment and CI/CD

The pipeline (`.github/workflows/ci.yml`) runs on every pull request and push to `main`:
build → tests against a throwaway SQL Server → website lint and build. On `main`, after the tests
pass, it calls the Render deploy hook and waits until `GET /api/health` on the deployed API returns
the commit that was just tested. The deployed URL and the hosting setup are maintained by the team
lead (branch `deploy`).
