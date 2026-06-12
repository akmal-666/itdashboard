# Dashboard Management System (DMS)

A centralized dashboard platform for monitoring IT Project Initiatives, Requirements, Resources, and Delivery.

## Tech Stack

- **Frontend**: Next.js 14 (App Router) + TypeScript
- **UI**: Shadcn UI + Tailwind CSS
- **Charts**: Recharts
- **Backend**: Next.js API Routes
- **Database**: SQLite (better-sqlite3)
- **File parsing**: xlsx library

## Quick Start

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Default Credentials

| Username | Password  | Role   |
|----------|-----------|--------|
| admin    | admin123  | Admin  |
| viewer   | viewer123 | Viewer |

## Features

- **Multi Dashboard Management** — Create, Clone, Archive dashboards
- **Incremental Excel Import** — Insert & Update with preview validation
- **KPI Cards** — 9 key metrics with trend indicators
- **Interactive Charts** — Click-to-filter cross-filtering
- **Requirement Table** — Sortable, paginated, searchable
- **Resource Utilization** — Capacity vs Actual MD
- **Delivery Timeline** — Target vs Actual per month
- **Import History** — Track all Excel imports
- **Role Based Access** — Admin (full) / Viewer (read-only)

## Excel Import Template

Create an Excel file with these 3 sheets:

### Sheet 1: `Requirement`
| Req ID | Title | Category | Platform | Requestor | PIC | Status | Progress | Start Date | Due Date | Planned MD | Actual MD |
|--------|-------|----------|----------|-----------|-----|--------|----------|------------|----------|------------|-----------|

**Valid Status values**: Backlog, In Progress, Completed, On Hold, Cancelled

### Sheet 2: `Resource Capacity`
| Team | Month | Capacity MD |
|------|-------|-------------|

### Sheet 3: `Delivery Target`
| Month | Team | Target | Actual |
|-------|------|--------|--------|

## Project Structure

```
dms/
├── app/
│   ├── api/           # API routes (auth, dashboards, charts, import)
│   ├── dashboard/     # Dashboard pages
│   └── login/         # Login page
├── components/
│   ├── dashboard/     # Chart & KPI components
│   ├── layout/        # Sidebar & Header
│   ├── modals/        # Import & Add Dashboard modals
│   ├── providers/     # Zustand stores
│   └── ui/            # Shadcn UI components
├── lib/
│   ├── db.ts          # SQLite setup
│   ├── auth.ts        # JWT auth utilities
│   ├── seed.ts        # Database seeder
│   └── utils.ts       # Utilities
└── types/
    └── index.ts       # TypeScript types
```
