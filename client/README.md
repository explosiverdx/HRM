# HRMS Client

React + Vite frontend for the HRMS portal.

## Structure

```
src/
├── App.jsx             # Route definitions
├── main.jsx            # Entry point
├── index.css           # Tailwind + global styles
├── pages/              # Feature pages (by domain)
│   ├── auth/           # Login
│   ├── dashboard/      # Main & HR dashboards
│   ├── core/           # Employees, departments
│   ├── attendance/     # Check-in, GPS, reports
│   ├── leave/          # Leave management
│   ├── payroll/        # Salary, payslips
│   ├── recruitment/    # Jobs, candidates
│   ├── performance/    # Reviews, KPIs
│   ├── reports/        # Analytics & exports
│   ├── settings/       # Admin settings
│   └── ess/            # Self-service (help, inbox, chat)
├── components/         # Shared UI (Modal, DataTable, etc.)
├── layouts/
│   └── AppLayout.jsx   # Sidebar + header shell
├── context/
│   └── AuthContext.jsx # Login state
├── hooks/              # Custom React hooks
└── services/
    └── api.js          # Axios instance (API client)
```

## Commands

```bash
npm run dev      # Start dev server (http://localhost:5173)
npm run build    # Production build
npm run preview  # Preview production build
```

## Environment

Copy `.env.example` to `.env`:

```env
VITE_API_URL=http://localhost:5001/api
```

Restart the dev server after changing `.env`.

## Adding a page

1. Create component in `src/pages/<domain>/MyPage.jsx`
2. Add route in `src/App.jsx`
3. Add nav link in `src/layouts/AppLayout.jsx` if needed

See **[../brain.md](../brain.md)** for full conventions.
