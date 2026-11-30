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
