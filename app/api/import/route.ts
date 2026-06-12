import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getTokenFromRequest } from '@/lib/auth';
import * as XLSX from 'xlsx';
import { REQUIREMENT_STATUSES } from '@/types';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

function parseExcelDate(val: unknown): string {
  if (!val) return '';
  if (typeof val === 'number') {
    // Excel serial date
    const date = XLSX.SSF.parse_date_code(val);
    if (date) {
      const m = String(date.m).padStart(2, '0');
      const d = String(date.d).padStart(2, '0');
      return `${date.y}-${m}-${d}`;
    }
  }
  if (typeof val === 'string') {
    const d = new Date(val);
    if (!isNaN(d.getTime())) return d.toISOString().split('T')[0];
    return val;
  }
  return '';
}

function validateRequirementRow(row: Record<string, unknown>, index: number, existingIds: Set<string>, batchIds: Set<string>) {
  const errors: string[] = [];
  const reqId = String(row['Req ID'] || row['req_id'] || '').trim();
  const title = String(row['Title'] || row['title'] || '').trim();
  const status = String(row['Status'] || row['status'] || '').trim();
  const progress = Number(row['Progress'] || row['progress'] || 0);
  const plannedMD = Number(row['Planned MD'] || row['planned_md'] || 0);
  const actualMD = Number(row['Actual MD'] || row['actual_md'] || 0);

  if (!reqId) errors.push('Req ID is required');
  if (!title) errors.push('Title is required');
  if (status && !REQUIREMENT_STATUSES.includes(status as any)) {
    errors.push(`Invalid status: "${status}". Must be one of: ${REQUIREMENT_STATUSES.join(', ')}`);
  }
  if (isNaN(progress) || progress < 0 || progress > 100) {
    errors.push('Progress must be 0-100');
  }
  if (isNaN(plannedMD) || plannedMD < 0) errors.push('Planned MD must be >= 0');
  if (isNaN(actualMD) || actualMD < 0) errors.push('Actual MD must be >= 0');

  const isUpdate = existingIds.has(reqId);
  const isDuplicate = batchIds.has(reqId);

  if (isDuplicate && reqId) {
    errors.push(`Duplicate Req ID in this file: "${reqId}"`);
  }
  if (reqId) batchIds.add(reqId);

  return { errors, isUpdate };
}

export async function POST(request: NextRequest) {
  const session = await getTokenFromRequest(request);
  if (!session) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  if (session.role !== 'admin') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const dashboardId = Number(formData.get('dashboardId'));
    const preview = formData.get('preview') === 'true';

    if (!file) return NextResponse.json({ success: false, error: 'No file uploaded' }, { status: 400 });
    if (!dashboardId) return NextResponse.json({ success: false, error: 'dashboardId required' }, { status: 400 });
    if (file.size > MAX_FILE_SIZE) return NextResponse.json({ success: false, error: 'File too large (max 10MB)' }, { status: 400 });

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: false });

    const db = getDb();

    // Get existing req IDs for this dashboard
    const existingRows = db.prepare('SELECT req_id FROM requirements WHERE dashboard_id = ?').all(dashboardId) as { req_id: string }[];
    const existingIds = new Set(existingRows.map(r => r.req_id));

    const result: {
      requirements: { rows: any[]; totalRows: number; validRows: number; errorRows: number; insertRows: number; updateRows: number };
      resourceCapacity: { rows: any[]; totalRows: number; errorRows: number };
      deliveryTarget: { rows: any[]; totalRows: number; errorRows: number };
    } = {
      requirements: { rows: [], totalRows: 0, validRows: 0, errorRows: 0, insertRows: 0, updateRows: 0 },
      resourceCapacity: { rows: [], totalRows: 0, errorRows: 0 },
      deliveryTarget: { rows: [], totalRows: 0, errorRows: 0 },
    };

    // Parse Requirement sheet
    const reqSheet = workbook.Sheets['Requirement'] || workbook.Sheets[workbook.SheetNames[0]];
    if (reqSheet) {
      const rows = XLSX.utils.sheet_to_json(reqSheet, { defval: '' }) as Record<string, unknown>[];
      result.requirements.totalRows = rows.length;
      const batchIds = new Set<string>();

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const { errors, isUpdate } = validateRequirementRow(row, i, existingIds, batchIds);
        const parsedRow = {
          rowIndex: i + 2,
          req_id: String(row['Req ID'] || row['req_id'] || '').trim(),
          title: String(row['Title'] || row['title'] || '').trim(),
          category: String(row['Category'] || row['category'] || '').trim(),
          platform: String(row['Platform'] || row['platform'] || '').trim(),
          requestor: String(row['Requestor'] || row['requestor'] || '').trim(),
          pic: String(row['PIC'] || row['pic'] || '').trim(),
          status: String(row['Status'] || row['status'] || 'Backlog').trim(),
          progress: Number(row['Progress'] || row['progress'] || 0),
          start_date: parseExcelDate(row['Start Date'] || row['start_date']),
          due_date: parseExcelDate(row['Due Date'] || row['due_date']),
          planned_md: Number(row['Planned MD'] || row['planned_md'] || 0),
          actual_md: Number(row['Actual MD'] || row['actual_md'] || 0),
          errors,
          isUpdate,
        };
        result.requirements.rows.push(parsedRow);
        if (errors.length === 0) {
          result.requirements.validRows++;
          if (isUpdate) result.requirements.updateRows++;
          else result.requirements.insertRows++;
        } else {
          result.requirements.errorRows++;
        }
      }
    }

    // Parse Resource Capacity sheet
    const rcSheet = workbook.Sheets['Resource Capacity'];
    if (rcSheet) {
      const rows = XLSX.utils.sheet_to_json(rcSheet, { defval: '' }) as Record<string, unknown>[];
      result.resourceCapacity.totalRows = rows.length;
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const errors: string[] = [];
        const team = String(row['Team'] || row['team'] || '').trim();
        const month = String(row['Month'] || row['month'] || '').trim();
        const capacity = Number(row['Capacity MD'] || row['capacity_md'] || 0);
        if (!team) errors.push('Team is required');
        if (!month) errors.push('Month is required');
        if (isNaN(capacity) || capacity < 0) errors.push('Capacity MD must be >= 0');
        result.resourceCapacity.rows.push({ rowIndex: i + 2, team, month, capacity_md: capacity, errors });
        if (errors.length > 0) result.resourceCapacity.errorRows++;
      }
    }

    // Parse Delivery Target sheet
    const dtSheet = workbook.Sheets['Delivery Target'];
    if (dtSheet) {
      const rows = XLSX.utils.sheet_to_json(dtSheet, { defval: '' }) as Record<string, unknown>[];
      result.deliveryTarget.totalRows = rows.length;
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const errors: string[] = [];
        const month = String(row['Month'] || row['month'] || '').trim();
        const team = String(row['Team'] || row['team'] || '').trim();
        const target = Number(row['Target'] || row['target'] || 0);
        const actual = Number(row['Actual'] || row['actual'] || 0);
        if (!month) errors.push('Month is required');
        if (!team) errors.push('Team is required');
        if (isNaN(target) || target < 0) errors.push('Target must be >= 0');
        if (isNaN(actual) || actual < 0) errors.push('Actual must be >= 0');
        result.deliveryTarget.rows.push({ rowIndex: i + 2, month, team, target, actual, errors });
        if (errors.length > 0) result.deliveryTarget.errorRows++;
      }
    }

    if (preview) {
      return NextResponse.json({ success: true, data: result });
    }

    // Actually import
    const allErrors: string[] = [];
    let totalInserted = 0;
    let totalUpdated = 0;
    let totalErrors = 0;

    const importData = db.transaction(() => {
      // Import requirements
      for (const row of result.requirements.rows) {
        if (row.errors.length > 0) {
          totalErrors++;
          allErrors.push(`Row ${row.rowIndex}: ${row.errors.join('; ')}`);
          continue;
        }
        try {
          if (row.isUpdate) {
            db.prepare(`
              UPDATE requirements SET
                title = ?, category = ?, platform = ?, requestor = ?, pic = ?,
                status = ?, progress = ?, start_date = ?, due_date = ?,
                planned_md = ?, actual_md = ?, updated_at = datetime('now')
              WHERE dashboard_id = ? AND req_id = ?
            `).run(row.title, row.category, row.platform, row.requestor, row.pic,
              row.status, row.progress, row.start_date, row.due_date,
              row.planned_md, row.actual_md, dashboardId, row.req_id);
            totalUpdated++;
          } else {
            db.prepare(`
              INSERT INTO requirements
                (dashboard_id, req_id, title, category, platform, requestor, pic, status, progress, start_date, due_date, planned_md, actual_md)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `).run(dashboardId, row.req_id, row.title, row.category, row.platform, row.requestor,
              row.pic, row.status, row.progress, row.start_date, row.due_date, row.planned_md, row.actual_md);
            totalInserted++;
          }
        } catch (e) {
          totalErrors++;
          allErrors.push(`Row ${row.rowIndex}: ${(e as Error).message}`);
        }
      }

      // Import resource capacity
      for (const row of result.resourceCapacity.rows) {
        if (row.errors.length > 0) continue;
        try {
          db.prepare(`
            INSERT INTO resource_capacity (dashboard_id, team, month, capacity_md)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(dashboard_id, team, month) DO UPDATE SET capacity_md = excluded.capacity_md
          `).run(dashboardId, row.team, row.month, row.capacity_md);
        } catch (e) {
          allErrors.push(`Resource row ${row.rowIndex}: ${(e as Error).message}`);
        }
      }

      // Import delivery targets
      for (const row of result.deliveryTarget.rows) {
        if (row.errors.length > 0) continue;
        try {
          db.prepare(`
            INSERT INTO delivery_target (dashboard_id, month, team, target, actual)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(dashboard_id, month, team) DO UPDATE SET target = excluded.target, actual = excluded.actual
          `).run(dashboardId, row.month, row.team, row.target, row.actual);
        } catch (e) {
          allErrors.push(`Delivery row ${row.rowIndex}: ${(e as Error).message}`);
        }
      }
    });

    importData();

    const totalRows = result.requirements.totalRows;
    const importStatus = totalErrors === 0 ? 'success' : totalInserted + totalUpdated > 0 ? 'partial' : 'failed';

    // Save to import history
    db.prepare(`
      INSERT INTO import_history (dashboard_id, filename, imported_by, total_rows, inserted_rows, updated_rows, error_rows, status, errors_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(dashboardId, file.name, session.userId, totalRows, totalInserted, totalUpdated, totalErrors, importStatus, JSON.stringify(allErrors.slice(0, 50)));

    return NextResponse.json({
      success: true,
      data: {
        totalRows,
        inserted: totalInserted,
        updated: totalUpdated,
        errors: totalErrors,
        status: importStatus,
        errorMessages: allErrors.slice(0, 20),
      },
    });
  } catch (err) {
    console.error('Import error:', err);
    return NextResponse.json({ success: false, error: `Import failed: ${(err as Error).message}` }, { status: 500 });
  }
}
