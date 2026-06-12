# Deploy Guide — Cloudflare (Versi Alternatif via Vercel)

> **Catatan Penting:**  
> Project ini menggunakan **better-sqlite3** (Node.js native module) dan **Next.js App Router** yang **tidak bisa langsung di-deploy ke Cloudflare Pages/Workers** karena CF tidak mendukung Node.js native modules.  
> 
> Ada **2 opsi deploy**:
> 1. ✅ **Vercel** (Recommended — paling mudah, gratis)  
> 2. ✅ **Cloudflare Pages + D1** (Perlu migrasi database, dijelaskan di bawah)

---

## OPSI 1: Deploy ke Vercel (Paling Mudah)

### Prasyarat
- Akun [Vercel](https://vercel.com) (gratis)
- Akun [GitHub](https://github.com)
- Node.js 18+ di lokal

### Langkah-langkah

#### Step 1 — Push ke GitHub

```bash
cd "/Users/macbookair/Desktop/it dashboard/dms"

# Init git
git init
git add .
git commit -m "Initial commit: DMS Dashboard"

# Buat repo di GitHub (via web atau CLI)
gh repo create dms-dashboard --private

# Push
git remote add origin https://github.com/<username>/dms-dashboard.git
git push -u origin main
```

#### Step 2 — Deploy ke Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Login
vercel login

# Deploy (dari folder project)
vercel

# Ikuti prompt:
# - Set up project? → Y
# - Directory → ./
# - Override settings? → N
```

#### Step 3 — Set Environment Variables di Vercel

Buka **Vercel Dashboard** → Project → Settings → Environment Variables, tambahkan:

| Variable | Value |
|----------|-------|
| `JWT_SECRET` | `ganti-dengan-random-string-panjang-min-32-char` |
| `NEXT_PUBLIC_APP_NAME` | `Dashboard Management System` |

> **Note:** Di Vercel, database SQLite disimpan di `/tmp` (ephemeral). Untuk production yang persistent, gunakan **Turso** atau **PlanetScale** (lihat bawah).

#### Step 4 — Seed Database

Setelah deploy, buka browser:
```
https://your-app.vercel.app/api/seed
```

Login dengan:
- Username: `admin`
- Password: `admin123`

---

## OPSI 2: Deploy ke Cloudflare Pages + D1

Ini membutuhkan migrasi dari SQLite (better-sqlite3) ke **Cloudflare D1** (SQLite-based, edge).

### Prasyarat
- Akun [Cloudflare](https://dash.cloudflare.com) (gratis)
- `wrangler` CLI: `npm install -g wrangler`
- Node.js 18+

### Step 1 — Login Wrangler

```bash
wrangler login
```

### Step 2 — Buat D1 Database

```bash
wrangler d1 create dms-db
```

Salin output `database_id` yang muncul.

### Step 3 — Buat wrangler.toml

Buat file `wrangler.toml` di root project:

```toml
name = "dms-dashboard"
compatibility_date = "2024-01-01"
pages_build_output_dir = ".vercel/output/static"

[[d1_databases]]
binding = "DB"
database_name = "dms-db"
database_id = "PASTE-DATABASE-ID-DISINI"
```

### Step 4 — Buat File Migrasi D1

Buat folder `migrations/` dan file `migrations/0001_init.sql`:

```sql
-- Tabel users
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'viewer' CHECK(role IN ('admin', 'viewer')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Tabel dashboards
CREATE TABLE IF NOT EXISTS dashboards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  color TEXT DEFAULT '#3b82f6',
  is_archived INTEGER NOT NULL DEFAULT 0,
  created_by INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Tabel requirements
CREATE TABLE IF NOT EXISTS requirements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dashboard_id INTEGER NOT NULL,
  req_id TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT DEFAULT '',
  platform TEXT DEFAULT '',
  requestor TEXT DEFAULT '',
  pic TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Backlog',
  progress INTEGER NOT NULL DEFAULT 0,
  start_date TEXT DEFAULT '',
  due_date TEXT DEFAULT '',
  planned_md REAL NOT NULL DEFAULT 0,
  actual_md REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(dashboard_id, req_id)
);

-- Tabel resource_capacity
CREATE TABLE IF NOT EXISTS resource_capacity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dashboard_id INTEGER NOT NULL,
  team TEXT NOT NULL,
  month TEXT NOT NULL,
  capacity_md REAL NOT NULL DEFAULT 0,
  UNIQUE(dashboard_id, team, month)
);

-- Tabel delivery_target
CREATE TABLE IF NOT EXISTS delivery_target (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dashboard_id INTEGER NOT NULL,
  month TEXT NOT NULL,
  team TEXT NOT NULL,
  target INTEGER NOT NULL DEFAULT 0,
  actual INTEGER NOT NULL DEFAULT 0,
  UNIQUE(dashboard_id, month, team)
);

-- Tabel import_history
CREATE TABLE IF NOT EXISTS import_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dashboard_id INTEGER NOT NULL,
  filename TEXT NOT NULL,
  imported_by INTEGER NOT NULL,
  total_rows INTEGER NOT NULL DEFAULT 0,
  inserted_rows INTEGER NOT NULL DEFAULT 0,
  updated_rows INTEGER NOT NULL DEFAULT 0,
  error_rows INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'success',
  errors_json TEXT DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_requirements_dashboard ON requirements(dashboard_id);
CREATE INDEX IF NOT EXISTS idx_requirements_status ON requirements(status);
CREATE INDEX IF NOT EXISTS idx_resource_capacity_dashboard ON resource_capacity(dashboard_id);
CREATE INDEX IF NOT EXISTS idx_delivery_target_dashboard ON delivery_target(dashboard_id);
CREATE INDEX IF NOT EXISTS idx_import_history_dashboard ON import_history(dashboard_id);

-- Seed admin user (password: admin123)
INSERT OR IGNORE INTO users (username, password_hash, role)
VALUES ('admin', '$2a$10$N.Ql.vBJVGE2IB1iiWr7OOdCqBfEk1pRo5R/D.8mzULR3M5M5zJMG', 'admin');
```

### Step 5 — Jalankan Migrasi

```bash
# Untuk development (local)
wrangler d1 execute dms-db --local --file=migrations/0001_init.sql

# Untuk production
wrangler d1 execute dms-db --file=migrations/0001_init.sql
```

### Step 6 — Modifikasi next.config.js untuk CF Pages

Ubah `next.config.js`:

```js
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Untuk Cloudflare Pages, gunakan edge runtime
  experimental: {
    runtime: 'edge',
  },
};

module.exports = nextConfig;
```

### Step 7 — Build & Deploy

```bash
# Build untuk Cloudflare Pages
npm run build

# Deploy
wrangler pages deploy .next/

# Atau dengan Pages Direct Upload
wrangler pages project create dms-dashboard
wrangler pages deploy .next/ --project-name=dms-dashboard
```

### Step 8 — Set Environment Variables di CF Dashboard

Buka **Cloudflare Dashboard** → Pages → Project → Settings → Environment variables:

| Variable | Value |
|----------|-------|
| `JWT_SECRET` | `string-random-minimal-32-karakter` |
| `NEXT_PUBLIC_APP_NAME` | `Dashboard Management System` |

---

## OPSI 3: Server VPS (Paling Reliable untuk SQLite)

Jika ingin tetap pakai SQLite tanpa modifikasi code:

```bash
# Di server (Ubuntu/Debian)
# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Clone repo
git clone https://github.com/<username>/dms-dashboard.git
cd dms-dashboard

# Install deps
npm install

# Build
npm run build

# Set env vars
echo 'JWT_SECRET=your-secret-key' > .env.production.local
echo 'DATABASE_PATH=./dms.db' >> .env.production.local

# Seed database
node -e "require('./lib/seed').ensureSeeded()"

# Start dengan PM2 (process manager)
npm install -g pm2
pm2 start "npm start" --name dms-dashboard
pm2 startup
pm2 save

# Setup Nginx reverse proxy (optional)
sudo apt install nginx
sudo nano /etc/nginx/sites-available/dms
```

Nginx config:
```nginx
server {
    listen 80;
    server_name yourdomain.com;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## Development Lokal

```bash
cd "/Users/macbookair/Desktop/it dashboard/dms"

# Install dependencies (sudah ada)
npm install

# Seed database (hanya pertama kali)
# Jalankan app dulu, lalu buka http://localhost:3000/api/seed

# Jalankan development server
npm run dev
```

Buka: **http://localhost:3000**

Login default:
- **Username:** `admin`
- **Password:** `admin123`

---

## Akun Default

| Username | Password | Role |
|----------|----------|------|
| `admin` | `admin123` | Admin |
| `viewer` | `viewer123` | Viewer |

> **WAJIB GANTI PASSWORD** setelah pertama login di production!

---

## Troubleshooting

### Error: `better-sqlite3` tidak bisa di-load
Ini terjadi jika deploy ke Cloudflare Workers/Pages langsung.  
**Solusi:** Gunakan Vercel atau VPS, atau migrasi ke D1 (Opsi 2).

### Error: Database not found
```bash
# Jalankan seed
curl -X GET https://your-app/api/seed
```

### Error: JWT expired
Logout dan login ulang. Token expires setiap 8 jam.

### Build error: Module not found
```bash
npm install
npm run build
```

---

## Struktur File Penting

```
dms/
├── app/
│   ├── api/
│   │   ├── auth/         # Login, logout, me
│   │   ├── dashboards/   # CRUD dashboard
│   │   ├── requirements/ # CRUD requirements
│   │   ├── import/       # Excel import
│   │   ├── kpi/          # KPI metrics
│   │   ├── charts/       # Chart data
│   │   ├── template/     # Download Excel template
│   │   └── seed/         # Initialize database
│   ├── dashboard/        # Dashboard pages
│   └── login/            # Login page
├── components/
│   ├── dashboard/        # Chart & KPI components
│   ├── layout/           # Sidebar, Header
│   ├── modals/           # Import, AddDashboard
│   └── ui/               # Shadcn components
├── lib/
│   ├── db.ts             # SQLite database
│   ├── auth.ts           # JWT authentication
│   └── seed.ts           # Default data
├── types/
│   └── index.ts          # TypeScript types
├── dms.db                # SQLite database file
└── .env.local            # Environment variables
```
