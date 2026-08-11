# HRMS Portal

Full-stack Human Resource Management System built with **React + Vite**, **Express**, and **PostgreSQL (Prisma)**.

## Features

- Employee management & profiles
- Attendance (check-in/out, GPS, geofence, route history)
- Leave management
- Payroll, recruitment, performance modules (partial)
- Help desk, inbox, chat, approvals
- Role-based access (admin, hr, manager, employee)

## Prerequisites

- Node.js 18+
- PostgreSQL 16 (or Docker)
- npm

## Setup

### 1. Install dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 2. Configure environment

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Edit `server/.env` — set `DATABASE_URL` to your PostgreSQL connection string.

### 3. Start PostgreSQL

**Option A — Docker (recommended):**

```bash
docker run -d --name hrms_postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=deepak \
  -e POSTGRES_DB=hrm \
  -p 5433:5432 \
  postgres:16
```

Set `DATABASE_URL=postgresql://postgres:deepak@localhost:5433/hrm` in `server/.env`.

**Option B — Local PostgreSQL:** update `DATABASE_URL` with your credentials.

### 4. Run migrations & seed

```bash
cd server
npx prisma migrate deploy
npm run seed
```

### 5. Start the apps

```bash
# Terminal 1 — API
cd server && npm run dev

# Terminal 2 — Frontend
cd client && npm run dev
```

Open **http://localhost:5173**

### Default login

```
Email:    admin@hrms.com
Password: Admin@12345
```

## Project structure

See **[brain.md](./brain.md)** for the full developer guide — architecture, domain map, conventions, and known gaps.

```
hrm/
├── brain.md           # Developer knowledge base
├── client/            # React frontend
├── server/            # Express API + Prisma
├── docker-compose.yml
└── scripts/
```

## API

- Health: `GET /`
- Auth: `POST /api/auth/login`, `GET /api/auth/me`
- All modules under `/api/*` — see `server/src/routes/index.js`

## Tech stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, Vite, Tailwind CSS, React Router |
| Backend | Express, JWT, bcrypt |
| Database | PostgreSQL, Prisma ORM |
| Dev tools | nodemon, Docker |
