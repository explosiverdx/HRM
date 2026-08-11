# HRMS Server

Express REST API for the HRMS portal. All data is stored in **PostgreSQL** via Prisma.

## Structure

```
src/
├── app.js              # Express app (middleware, routes)
├── server.js           # Entry point
├── config/
│   └── prisma.js       # Prisma client singleton
├── middleware/
│   ├── authMiddleware.js   # JWT protect + authorize
│   ├── errorMiddleware.js
│   └── validate.js
├── routes/             # HTTP route definitions (by domain)
│   ├── index.js        # Registers all routes on the app
│   ├── auth/
│   ├── core/           # users, departments, employees
│   ├── attendance/
│   ├── leave/
│   ├── payroll/
│   ├── recruitment/
│   ├── performance/
│   ├── reports/
│   ├── settings/
│   └── ess/            # employee self-service
├── controllers/      # Business logic (mirrors routes/ domains)
├── seed/
│   └── adminSeed.js    # Initial admin + sample data
└── utils/
```

## Commands

```bash
npm run dev              # Start with nodemon
npm run start            # Production start
npm run seed             # Seed admin user + sample data
npx prisma migrate deploy  # Apply migrations
npx prisma studio        # Open DB GUI
```

## Environment

Copy `.env.example` to `.env`:

```env
PORT=5001
DATABASE_URL=postgresql://postgres:deepak@localhost:5433/hrm
JWT_SECRET=change_this_super_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
ADMIN_EMAIL=admin@hrms.com
ADMIN_PASSWORD=Admin@12345
```

## Adding a route

1. Create controller in `src/controllers/<domain>/`
2. Create route file in `src/routes/<domain>/`
3. Register in `src/routes/index.js`

See **[../brain.md](../brain.md)** for full conventions.
