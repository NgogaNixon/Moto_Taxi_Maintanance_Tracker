# Contribution summary

Four members, one repository, one feature branch per member, merged into `main` through pull
requests. Shared files (`ApplicationDbContext`, `App.jsx`, `menu.js`) have a marked place per member.

| Member | GitHub | Branch | Role |
|---|---|---|---|
| Member 1 (team lead) | NgogaNixon (commits as Nixon / Ngoga Nixon) | `auth`, `fix-migrations`, `deploy` | Login, MFA, website shell, merging and deployment |
| Member 2 | Eng-Shemah | `motorcycles` | Project setup, motorcycles, garages, user management, testing, performance, CI |
| Member 3 | Ndayizeyeeugene | `repairs` | Service requests |
| Member 4 | NSHUTI-5 (commits as Nshuti Dorothy) | `parts-reports` | Spare parts, parts used, costs, reports |

## Member 1: authentication, website base, integration

- PRs #1, #2, #3, #4 (`auth`), #8 (`fix-migrations`); deployment work on branch `deploy`.
- Commits: `e3221c1` User model and cookie authentication · `c7907ce` React base, Login and Register ·
  `0aa57ec` Admin MFA (TOTP), strong passwords, app shell, role menu, idle logout ·
  `5126c15` display controls (text size, dark mode) · `bdcb03b` login fixes and one `InitialCreate` migration ·
  `308c8ec`, `f9eb3ab` (branch `deploy`) PostgreSQL and Dockerfile for Render.
- Merged the pull requests into `main`.

## Member 2: motorcycles, garages, users; tests, performance and CI

- PRs #7 (`motorcycles`) and the PR that adds this file.
- Commits: `f3e5eac` empty Web API project · `ecbd2bc` empty React project with API proxy ·
  `3c52d58` shared `ApplicationDbContext` · `1946ddb` README for end users ·
  `feecbb5` motorcycles, garages and users API and pages · `fd01de3` page redesign and team password rules ·
  `9524191` migration rebuilt after MFA.
- In the final PR: admin assignment and mechanic jobs (completing the main workflow), bug fixes found
  while testing `main`, rate limiting and error handling, automated tests (`MotoCare.Tests`),
  load tests and optimisation (`perf`, `docs/technical-report.md`), CI pipeline, README.

## Member 3: service requests

- PR #5 (`repairs`).
- Commits: `32bf418` motorcycle and service request APIs · `924da12` service requests feature
  (list, new request, details pages) · `668b454` Repair model and repair cost service ·
  `71b5611` migration fix.

## Member 4: spare parts, costs and reports

- PR #6 (`parts-reports`); documentation `docs/member4-parts-reports.md`.
- Commits: `c7b178d`, `26a9fef` SparePart and RepairPart models · `fd3eb4e`, `95f2dfd` spare parts API and page ·
  `a3365b3`, `f5c87dc` record parts used API and page · `928ac06`, `19351c1`, `25fee3f`, `2f5df3c`, `4145c19`
  reports (low stock, repairs per motorcycle, cost per owner, overdue services, monthly income per garage) ·
  `afdc49a`, `c182b58` owner repair costs · `7f59e43` caching · `647c3c3`, `22785f7` fixes ·
  `355a1b9` merge conflict resolution · `40cb992` documentation.

## Shared work

- **Database:** one `ApplicationDbContext` with a section per member; migrations were reset to one
  `InitialCreate` by Member 1 after merging.
- **Design:** colours, fonts and layout from Member 1, used by every page.
- **Merge conflicts:** Member 4 resolved conflicts with the repairs branch; Member 2 documented the
  overlap between PRs #5 and #7 (both added a `Motorcycle` model) and the merge order.
- **Reviews:** every change reached `main` through a pull request merged by the lead. No approving
  reviews are recorded on GitHub.
