# Parts, costs and reports (Member 4)

## Who uses it
| User | What they do |
|---|---|
| Admin | Adds spare parts with price and stock, reads the reports |
| Mechanic | Records the parts used in a repair |
| Owner | Sees the cost of their repairs (labour + parts) |

## Data flow
```mermaid
flowchart LR
    A[Admin adds spare parts with price and stock] --> B[(SpareParts)]
    C[Mechanic records a part used in a repair] --> D{Enough stock?}
    D -- No --> E[Clear message, nothing is saved]
    D -- Yes --> F[Stock goes down and the part is saved with its price at that moment]
    F --> B
    F --> G[Owner sees repair cost: labour + parts]
    B --> H[Admin sees the low stock report]
```

## Rules
- Total repair cost = labour cost + sum of (quantity x unit price).
- The unit price is saved when the part is used, so a later price change does not change old repairs.
- Low stock means 5 or fewer left.
- A part that was used in a repair cannot be deleted.

## API
| Route | Who | What |
|---|---|---|
| GET /api/spare-parts | Admin, Mechanic | List parts |
| POST, PUT, DELETE /api/spare-parts | Admin | Add, edit, delete a part |
| GET, POST /api/repairs/{id}/parts | Mechanic | List or add parts used |
| DELETE /api/repairs/{id}/parts/{partId} | Mechanic | Remove a part and put the stock back |
| GET /api/reports/low-stock | Admin | Parts with 5 or fewer left |