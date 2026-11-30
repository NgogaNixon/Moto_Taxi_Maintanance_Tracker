# MotoCare - Moto Taxi Maintenance Tracker

- `MotoCare.Api`: ASP.NET Core Web API (.NET 8)
- `motocare-web`: React frontend (Vite)

## Run

Start the API:

```
cd MotoCare.Api
dotnet run --launch-profile http
```

API runs on http://localhost:5222. Open http://localhost:5222/swagger to try it.

Start the frontend in a second terminal:

```
cd motocare-web
npm install
npm run dev
```

Frontend runs on http://localhost:5173.

## Calling the API from React

Start every API route with `api/`, for example `[Route("api/motorcycles")]`.
In React, call it without the host: `fetch('/api/motorcycles')`. Vite forwards it to the API.

## Branches

| Member | Branch | Part |
|---|---|---|
| 1 | `auth` | Login, register, roles |
| 2 | `motorcycles` | Motorcycles, garages, users management |
| 3 | `repairs` | Service requests and repairs |
| 4 | `parts-reports` | Spare parts, costs, reports |

Each member builds the API endpoints and the React pages for their own part.
Work only on your own branch. Open a pull request into `main` when your part is ready.
