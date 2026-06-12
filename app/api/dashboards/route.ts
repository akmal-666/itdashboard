import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getTokenFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const session = await getTokenFromRequest(request);
  if (!session) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

  try {
    const db = getDb();
    const { searchParams } = new URL(request.url);
    const includeArchived = searchParams.get('archived') === 'true';

    const query = `
      SELECT d.*, u.username as creator_name
      FROM dashboards d
      LEFT JOIN users u ON d.created_by = u.id
      WHERE d.is_archived = ?
      ORDER BY d.created_at DESC
    `;

    const dashboards = db.prepare(query).all(includeArchived ? 1 : 0);
    return NextResponse.json({ success: true, data: dashboards });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getTokenFromRequest(request);
  if (!session) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  if (session.role !== 'admin') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });

  try {
    const body = await request.json();
    const { name, description, color } = body;

    if (!name?.trim()) {
      return NextResponse.json({ success: false, error: 'Dashboard name is required' }, { status: 400 });
    }

    const db = getDb();
    const result = db.prepare(`
      INSERT INTO dashboards (name, description, color, created_by)
      VALUES (?, ?, ?, ?)
    `).run(name.trim(), description || '', color || '#3b82f6', session.userId);

    const dashboard = db.prepare(`
      SELECT d.*, u.username as creator_name
      FROM dashboards d LEFT JOIN users u ON d.created_by = u.id
      WHERE d.id = ?
    `).get(result.lastInsertRowid);

    return NextResponse.json({ success: true, data: dashboard }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
