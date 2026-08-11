# HRMS Brain — Project Knowledge Base

> Single source of truth for developers working on the AlishbaTech HRMS portal.
> **Stack:** React (Vite) + Express + PostgreSQL (Prisma) — **no MongoDB**.

---

## Quick start

```bash
# 1. PostgreSQL (Docker)
docker start hrms_postgres   # or: docker run -d --name hrms_postgres -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=deepak -e POSTGRES_DB=hrm -p 5433:5432 postgres:16

# 2. Server
cd server
cp .env.example .env         # set DATABASE_URL
npm install
npx prisma migrate deploy
npm run seed
npm run dev                  # http://localhost:5001

# 3. Client
cd client
cp .env.example .env         # VITE_API_URL=http://localhost:5001/api
npm install
npm run dev                  # http://localhost:5173
```

**Default login:** `admin@hrms.com` / `Admin@12345`

---

## Repository layout

```
hrm/
├── brain.md                 ← you are here
├── README.md                ← setup instructions
├── docker-compose.yml       ← Postgres + optional full stack
├── scripts/
│   └── reorganize.mjs       ← one-time folder reorg utility
├── client/                  ← React frontend
│   └── src/
│       ├── pages/           ← feature-grouped UI pages
│       ├── components/      ← shared UI
│       ├── layouts/         ← AppLayout (sidebar, header)
│       ├── context/         ← AuthContext
│       ├── hooks/           ← custom hooks
│       └── services/api.js  ← Axios client
└── server/                  ← Express API
    ├── prisma/
    │   ├── schema.prisma    ← 317 models (PostgreSQL)
    │   └── migrations/
    └── src/
        ├── app.js           ← Express app setup
        ├── server.js        ← entry point (listen)
        ├── config/          ← Prisma client
        ├── middleware/      ← auth, validation, errors
        ├── routes/          ← domain-grouped route files
        ├── controllers/     ← domain-grouped business logic
        ├── seed/            ← adminSeed.js
        └── utils/
```

---

## Domain map

Both **client pages** and **server routes/controllers** are organized by HR domain:

| Domain | Client `pages/` | Server `routes/` + `controllers/` | Maturity |
|--------|-----------------|-----------------------------------|----------|
| **auth** | Login | auth | ✅ Production |
| **dashboard** | Dashboard, HRDashboard | — | ⚠️ Mostly static charts |
| **core** | Employees, Departments, profiles | core (users, departments, employees) | ✅ Production |
| **attendance** | Check-in, GPS, breaks, reports | attendance, location | ✅ Production |
| **leave** | Apply leave, status, absences | leave, absence | ✅ Production |
| **payroll** | Salary, payslips, deductions | payroll, salary-slip | ⚠️ Partial (sample fallbacks) |
| **recruitment** | Jobs, candidates, interviews | recruitment | ⚠️ Partial |
| **performance** | KPIs, reviews, appraisals | performance | ⚠️ Partial |
| **reports** | Reports, export center | reports | ⚠️ Partial |
| **settings** | Roles, company, audit logs | settings, homepage | ⚠️ Some in-memory |
| **ess** | Help, inbox, chat, timesheets | ess/* routes | ✅ Mixed |

**ESS** = Employee Self-Service (approvals, life events, help desk, timesheets, etc.)

---

## Database

- **Only PostgreSQL** via Prisma (`server/prisma/schema.prisma`)
- Connection: `DATABASE_URL` in `server/.env`
- Migrations: `npx prisma migrate deploy`
- Seed: `npm run seed` (admin user + sample employee data)
- Local Docker Postgres uses port **5433** when macOS occupies 5432

### Core Prisma models (actively used)

- `User`, `Employee`, `Department`
- `LeaveRequest`, `LeaveBalance`, `LeaveType`
- `Attendance`, `AttendanceRecord`, `GPSLog`, `GeofenceLocation`
- `Payroll`, `PayrollRun`, `SalarySlip`, `SalaryStructure`
- `Timesheet`, `Notification`, `HelpDeskTicket`

Many other models exist in schema but are not fully wired to controllers yet.

---

## API conventions

- Base URL: `/api`
- Auth: `POST /api/auth/login` → JWT Bearer token
- All other routes: `Authorization: Bearer <token>`
- Response shape: `{ success: true, data: ... }` or `{ success: false, message: "..." }`
- Roles: `admin`, `hr`, `manager`, `employee`
- Route registration: `server/src/routes/index.js`

---

## Frontend conventions

- Routing: `client/src/App.jsx` (React Router v6)
- API calls: `import api from "../services/api"` (Axios)
- Auth state: `AuthContext` + `localStorage` (`hrms_token`, `hrms_user`)
- Styling: Tailwind CSS
- Layout: `AppLayout.jsx` (sidebar navigation)

---

## Environment variables

### Server (`server/.env`)

| Variable | Example | Purpose |
|----------|---------|---------|
| `PORT` | `5001` | API port |
| `DATABASE_URL` | `postgresql://postgres:deepak@localhost:5433/hrm` | Postgres connection |
| `JWT_SECRET` | random string | Token signing |
| `JWT_EXPIRES_IN` | `7d` | Token TTL |
| `CLIENT_URL` | `http://localhost:5173` | CORS origin |
| `ADMIN_EMAIL` | `admin@hrms.com` | Seed admin |
| `ADMIN_PASSWORD` | `Admin@12345` | Seed admin |

### Client (`client/.env`)

| Variable | Example | Purpose |
|----------|---------|---------|
| `VITE_API_URL` | `http://localhost:5001/api` | Backend base URL |

---

## Known gaps (what to build next)

### Not implemented (UI only / no backend)
- Benefits Library (`/benefits-library`)
- SF-50 Document (`/sf-50`)
- Time Requests (`/time-requests`)
- Reimbursements (sidebar only)
- Onboarding workflow
- Organization chart
- Shift roster management (admin CRUD)

### Incomplete (needs PostgreSQL persistence)
- Payroll sub-modules (remove `sampleRows` fallbacks)
- Recruitment pipeline (real resume upload, PDF generation)
- Performance reviews (full workflow)
- Settings modules stored in-memory (audit, branch, company profile)
- Dashboard analytics (replace hardcoded charts)

### Technical debt
- ~137 Prisma models unused in server code
- Legacy duplicate models: `Leave` vs `LeaveRequest`, `Payroll` vs `PayrollRun`
- Role permission matrix exists but is not enforced on all routes
- Sidebar badges are hardcoded counts

---

## Adding a new feature (checklist)

1. **Schema** — add/update models in `server/prisma/schema.prisma`
2. **Migration** — `npx prisma migrate dev --name describe_change`
3. **Controller** — create in `server/src/controllers/<domain>/`
4. **Routes** — create in `server/src/routes/<domain>/`, register in `routes/index.js`
5. **Page** — create in `client/src/pages/<domain>/`
6. **Route** — add to `client/src/App.jsx`
7. **Nav** — add to `AppLayout.jsx` sidebar if needed
8. **Seed** — optional sample data in `seed/adminSeed.js`

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `Permission denied` on vite/nodemon | `chmod +x node_modules/.bin/*` |
| Port 5000 in use (macOS AirPlay) | Use `PORT=5001` in server `.env` |
| Port 5001 in use | `lsof -i :5001` then kill duplicate process |
| Login "Request failed" | Check Postgres running, `DATABASE_URL` correct, client `VITE_API_URL` matches |
| Invalid DB credentials | Start Docker Postgres or fix password in `.env` |

---

## Scripts reference

| Command | Location | Purpose |
|---------|----------|---------|
| `npm run dev` | server / client | Start dev server |
| `npm run seed` | server | Seed admin + sample data |
| `npx prisma migrate deploy` | server | Apply migrations |
| `npx prisma studio` | server | Visual DB browser |
| `docker start hrms_postgres` | root | Start Postgres container |

---

*Last updated: August 2026 — PostgreSQL-only migration complete.*
