import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_PATH = process.env.DATABASE_PATH
  ? path.resolve(process.cwd(), process.env.DATABASE_PATH)
  : path.resolve(process.cwd(), 'dms.db');

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initializeSchema(db);
  }
  return db;
}

function initializeSchema(database: Database.Database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'viewer' CHECK(role IN ('admin', 'viewer')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS dashboards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      color TEXT DEFAULT '#3b82f6',
      is_archived INTEGER NOT NULL DEFAULT 0,
      created_by INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS requirements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      dashboard_id INTEGER NOT NULL,
      req_id TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT DEFAULT '',
      platform TEXT DEFAULT '',
      requestor TEXT DEFAULT '',
      pic TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Backlog' CHECK(status IN ('Backlog','In Progress','Completed','On Hold','Cancelled')),
      progress INTEGER NOT NULL DEFAULT 0 CHECK(progress >= 0 AND progress <= 100),
      start_date TEXT DEFAULT '',
      due_date TEXT DEFAULT '',
      planned_md REAL NOT NULL DEFAULT 0,
      actual_md REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(dashboard_id, req_id),
      FOREIGN KEY (dashboard_id) REFERENCES dashboards(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS resource_capacity (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      dashboard_id INTEGER NOT NULL,
      team TEXT NOT NULL,
      month TEXT NOT NULL,
      capacity_md REAL NOT NULL DEFAULT 0,
      UNIQUE(dashboard_id, team, month),
      FOREIGN KEY (dashboard_id) REFERENCES dashboards(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS delivery_target (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      dashboard_id INTEGER NOT NULL,
      month TEXT NOT NULL,
      team TEXT NOT NULL,
      target INTEGER NOT NULL DEFAULT 0,
      actual INTEGER NOT NULL DEFAULT 0,
      UNIQUE(dashboard_id, month, team),
      FOREIGN KEY (dashboard_id) REFERENCES dashboards(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS import_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      dashboard_id INTEGER NOT NULL,
      filename TEXT NOT NULL,
      imported_by INTEGER NOT NULL,
      total_rows INTEGER NOT NULL DEFAULT 0,
      inserted_rows INTEGER NOT NULL DEFAULT 0,
      updated_rows INTEGER NOT NULL DEFAULT 0,
      error_rows INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'success' CHECK(status IN ('success','partial','failed')),
      errors_json TEXT DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (dashboard_id) REFERENCES dashboards(id) ON DELETE CASCADE,
      FOREIGN KEY (imported_by) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_requirements_dashboard ON requirements(dashboard_id);
    CREATE INDEX IF NOT EXISTS idx_requirements_status ON requirements(status);
    CREATE INDEX IF NOT EXISTS idx_requirements_platform ON requirements(platform);
    CREATE INDEX IF NOT EXISTS idx_requirements_pic ON requirements(pic);
    CREATE INDEX IF NOT EXISTS idx_resource_capacity_dashboard ON resource_capacity(dashboard_id);
    CREATE INDEX IF NOT EXISTS idx_delivery_target_dashboard ON delivery_target(dashboard_id);
    CREATE INDEX IF NOT EXISTS idx_import_history_dashboard ON import_history(dashboard_id);
  `);
}

// ============================================================
// Helper query functions
// ============================================================

export function buildRequirementFilters(filters: Record<string, string>, dashboardId: number) {
  const conditions: string[] = ['r.dashboard_id = ?'];
  const params: (string | number)[] = [dashboardId];

  if (filters.year) {
    conditions.push(`(strftime('%Y', r.start_date) = ? OR strftime('%Y', r.due_date) = ?)`);
    params.push(filters.year, filters.year);
  }

  if (filters.quarter) {
    const qMonths: Record<string, string[]> = {
      Q1: ['01', '02', '03'],
      Q2: ['04', '05', '06'],
      Q3: ['07', '08', '09'],
      Q4: ['10', '11', '12'],
    };
    const months = qMonths[filters.quarter];
    if (months) {
      const placeholders = months.map(() => '?').join(',');
      conditions.push(`(strftime('%m', r.start_date) IN (${placeholders}) OR strftime('%m', r.due_date) IN (${placeholders}))`);
      params.push(...months, ...months);
    }
  }

  if (filters.semester) {
    const sMonths: Record<string, string[]> = {
      S1: ['01', '02', '03', '04', '05', '06'],
      S2: ['07', '08', '09', '10', '11', '12'],
    };
    const months = sMonths[filters.semester];
    if (months) {
      const placeholders = months.map(() => '?').join(',');
      conditions.push(`(strftime('%m', r.start_date) IN (${placeholders}) OR strftime('%m', r.due_date) IN (${placeholders}))`);
      params.push(...months, ...months);
    }
  }

  if (filters.month) {
    conditions.push(`(strftime('%m', r.start_date) = ? OR strftime('%m', r.due_date) = ?)`);
    params.push(filters.month, filters.month);
  }

  if (filters.platform) {
    conditions.push(`r.platform = ?`);
    params.push(filters.platform);
  }

  if (filters.status) {
    conditions.push(`r.status = ?`);
    params.push(filters.status);
  }

  if (filters.pic) {
    conditions.push(`r.pic = ?`);
    params.push(filters.pic);
  }

  if (filters.category) {
    conditions.push(`r.category = ?`);
    params.push(filters.category);
  }

  return { conditions, params };
}
