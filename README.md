# MotoCare - Moto Taxi Maintenance Tracker

MotoCare helps moto-taxi owners keep their motorcycles safe and working.
An owner asks for a service, the admin sends the job to a mechanic at a garage,
the mechanic repairs the motorcycle and records the parts used,
and the owner sees the cost and the full repair history.

## Who uses MotoCare

| User | What they do |
|---|---|
| **Owner** | Owns one or more motorcycles and asks for services |
| **Mechanic** | Works at a garage and repairs motorcycles |
| **Admin** | Manages users, garages and spare parts, and gives jobs to mechanics |

## What each user can do

### Owner

- Register and log in
- Add, edit and remove their motorcycles (plate number, model, year)
- Request a service with one button
- Follow the request: Requested, In Progress, Completed
- See the cost of each repair
- See the full repair history and the next service date of each motorcycle
- See which motorcycles are overdue for a service

### Mechanic

- Log in
- See the jobs given to them
- Update the job status
- Add repair notes and labour cost
- Record the spare parts used in a repair

### Admin

- Log in with an extra security step
- Add, edit and remove users, mechanics and garages
- See all service requests and give each one to a mechanic at a garage
- Add spare parts with price and stock
- Search motorcycles by plate number and filter requests by status or date
- See reports: repairs per motorcycle, total cost per owner, monthly income per garage,
  overdue services, low stock parts

## How a repair works

```mermaid
flowchart LR
    A[Owner requests a service] --> B[Admin assigns it to a mechanic]
    B --> C[Mechanic repairs the motorcycle]
    C --> D[Mechanic records parts and labour cost]
    D --> E[Stock goes down automatically]
    D --> F[Total cost is calculated]
    F --> G[Owner sees the cost and history]
```

**Total repair cost = labour cost + cost of parts used**

## Use cases

```mermaid
flowchart LR
    Owner((Owner))
    Mechanic((Mechanic))
    Admin((Admin))

    Owner --- U1[Manage my motorcycles]
    Owner --- U2[Request a service]
    Owner --- U3[Track request status]
    Owner --- U4[See costs and history]

    Mechanic --- U5[See my jobs]
    Mechanic --- U6[Update job and labour cost]
    Mechanic --- U7[Record parts used]

    Admin --- U8[Manage users and garages]
    Admin --- U9[Assign requests to mechanics]
    Admin --- U10[Manage spare parts]
    Admin --- U11[See reports]
```

## System structure

```mermaid
flowchart LR
    U[User in a web browser] --> W[MotoCare website<br/>React]
    W -->|requests| A[MotoCare API<br/>ASP.NET Core]
    A --> D[(Database<br/>SQL Server)]
```

| Part | Folder | What it does |
|---|---|---|
| Website | `motocare-web` | The pages users see and click |
| API | `MotoCare.Api` | Checks who the user is, applies the rules, and talks to the database |
| Database | SQL Server | Stores users, motorcycles, garages, requests, repairs and spare parts |

## Main information stored

| Information | Details |
|---|---|
| User | Name, email, role (Admin, Mechanic, Owner) |
| Motorcycle | Plate number, model, year, owner |
| Garage | Name, location |
| Service request | Motorcycle, problem, status, date |
| Repair | Request, mechanic, notes, labour cost |
| Spare part | Name, price, stock |
| Repair part | Repair, spare part, quantity used |

## Security

- Passwords are stored safely (hashed), never as plain text
- Each user only sees the pages for their role
- Admins log in with an extra security step
- Users must log in before using the system

## Run it on your PC

### Prerequisites

- .NET 8 SDK
- SQL Server LocalDB (comes with Visual Studio) or any SQL Server
- Node.js 20 or newer
- Python 3.10+ (only for the load-test scripts)
- An authenticator app (Google Authenticator, Microsoft Authenticator, ...) for the admin login

### Configuration

Secrets are never stored in the repository. The connection string in `appsettings.json` uses
Windows login to LocalDB, so it has no password. The first admin account is read from configuration.
Set it once with user secrets (stored in your user profile, outside the project):

```
cd MotoCare.Api
dotnet user-secrets set "SeedAdmin:Email" "admin@motocare.com"
dotnet user-secrets set "SeedAdmin:Password" "<a strong password of your choice>"
```

On a server use environment variables instead: `SeedAdmin__Email`, `SeedAdmin__Password` and
`ConnectionStrings__DefaultConnection`. The admin is only created when no admin exists yet.

| Setting | Default | Meaning |
|---|---|---|
| `ConnectionStrings:DefaultConnection` | LocalDB `MotoCareApiDB` | Database |
| `SeedAdmin:Email`, `SeedAdmin:Password` | none | First admin account |
| `RateLimit:LoginPerMinute` | 10 | Login and register attempts per minute per IP address |

### Start

1. API: `dotnet run --project MotoCare.Api --launch-profile https` (https://localhost:7251).
   The database and tables are created automatically on the first run.
2. Website: `cd motocare-web`, `npm install`, `npm run dev`, then open http://localhost:5173.
3. Log in with the admin email and password. The first time, add the setup key it shows to your
   authenticator app, then enter the 6-digit code. After that, every admin login needs the code.

If the API stops with **"There is already an object named 'Garages' in the database"**, your
database was made with the old migrations (they were reset to one `InitialCreate`). Delete your
local database once and run the API again:

```
dotnet ef database drop --force --project MotoCare.Api
```

### Demo accounts and sample data

`perf/seed.py` fills an **empty** database with synthetic data through the API: 300 owners,
600 motorcycles, 3000 service requests, 20 mechanics, 10 garages and 40 spare parts. All names and
plates are made up. Demo accounts are `owner001@demo.motocare` ... `owner300@demo.motocare` and
`mechanic01@demo.motocare` ... `mechanic20@demo.motocare`; their password is `DEMO_PASSWORD` in
`perf/seed.py` (demo data only, never use it for real accounts).

```
python perf/seed.py --admin-email admin@motocare.com --admin-password "<your admin password>"
```

To run it, start the API with a higher login limit, for example
`dotnet run --project MotoCare.Api --launch-profile https -- --RateLimit:LoginPerMinute=100000`.

### Automated tests

```
dotnet test MotoCare.Tests
```

The tests start the real API in memory, create a throwaway database, and delete it at the end.
They cover the full repair workflow, domain-rule failures (duplicate plate, duplicate garage,
not enough stock, editing a completed job, a past next-service date) and the security rules
(login required, MFA, roles, ownership, rate limit, safe error messages). To use another SQL
Server, set `TEST_SQL`, for example `Server=localhost,1433;User Id=sa;Password=...;TrustServerCertificate=True`.

### API description and example requests

- OpenAPI: `docs/openapi.json`, and Swagger UI at https://localhost:7251/swagger while the API runs.
- Example requests for the main workflow: `MotoCare.Api/MotoCare.Api.http` (open it in Visual Studio
  or VS Code and click "Send request").
- Health and running version: `GET /api/health` returns the commit the server was built from.

### Load test

```
python perf/loadtest.py --label my-run --admin-email admin@motocare.com --admin-password "<password>"
```

Results are saved in `perf/results/`. The method and the before/after numbers are in
`docs/technical-report.md`.

### CI/CD

`.github/workflows/ci.yml` runs on every pull request and every push to `main`: it builds the API,
runs the tests against a throwaway SQL Server, and lints and builds the website. On `main`, after the
tests pass, it triggers the Render deploy (secret `RENDER_DEPLOY_HOOK_URL`) and waits until
`API_URL/api/health` reports the new commit.

## Put it online (Render)

The `Dockerfile` builds the website and the API into one app. The API serves the website pages too.

1. On Render, create a free **PostgreSQL** database.
2. Create a **Web Service** from this repository with the **Docker** runtime.
3. Add these environment variables:
   - `DATABASE_URL`: the database's Internal Database URL
   - `SeedAdmin__Email` and `SeedAdmin__Password`: the first admin account
4. Deploy. Open `/api/health` to check it runs.

When `DATABASE_URL` is set, the API uses PostgreSQL and creates the tables on first start. Without it, the API uses SQL Server as before.

## More documents

- `docs/technical-report.md`: problem, architecture, data model, security, performance
- `docs/contributions.md`: who did what
- `docs/member4-parts-reports.md`: parts, costs and reports
