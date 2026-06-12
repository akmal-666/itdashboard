import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getTokenFromRequest } from '@/lib/auth';

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getTokenFromRequest(request);
  if (!session) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  if (session.role !== 'admin') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });

  try {
    const db = getDb();
    const original = db.prepare('SELECT * FROM dashboards WHERE id = ?').get(Number(params.id)) as {
      id: number; name: string; description: string; color: string;
    } | undefined;

    if (!original) return NextResponse.json({ success: false, error: 'Dashboard not found' }, { status: 404 });

    const body = await request.json().catch(() => ({}));
    const newName = body.name || `${original.name} (Copy)`;

    // Clone dashboard
    const newDash = db.prepare(`
      INSERT INTO dashboards (name, description, color, created_by)
      VALUES (?, ?, ?, ?)
    `).run(newName, original.description, original.color, session.userId);

    const newId = newDash.lastInsertRowid as number;

    // Clone requirements
    db.prepare(`
      INSERT INTO requirements (dashboard_id, req_id, title, category, platform, requestor, pic, status, progress, start_date, due_date, planned_md, actual_md)
      SELECT ?, req_id, title, category, platform, requestor, pic, status, progress, start_date, due_date, planned_md, actual_md
      FROM requirements WHERE dashboard_id = ?
    `).run(newId, Number(params.id));

    // Clone resource capacity
    db.prepare(`
      INSERT INTO resource_capacity (dashboard_id, team, month, capacity_md)
      SELECT ?, team, month, capacity_md FROM resource_capacity WHERE dashboard_id = ?
    `).run(newId, Number(params.id));

    // Clone delivery targets
    db.prepare(`
      INSERT INTO delivery_target (dashboard_id, month, team, target, actual)
      SELECT ?, month, team, target, actual FROM delivery_target WHERE dashboard_id = ?
    `).run(newId, Number(params.id));

    const newDashboard = db.prepare(`
      SELECT d.*, u.username as creator_name
      FROM dashboards d LEFT JOIN users u ON d.created_by = u.id
      WHERE d.id = ?
    `).get(newId);

    return NextResponse.json({ success: true, data: newDashboard }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
