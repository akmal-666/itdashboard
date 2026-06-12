import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getTokenFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getTokenFromRequest(request);
  if (!session) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

  try {
    const db = getDb();
    const dashboard = db.prepare(`
      SELECT d.*, u.username as creator_name
      FROM dashboards d LEFT JOIN users u ON d.created_by = u.id
      WHERE d.id = ?
    `).get(Number(params.id));

    if (!dashboard) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });
    return NextResponse.json({ success: true, data: dashboard });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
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
    db.prepare(`
      UPDATE dashboards SET name = ?, description = ?, color = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(name.trim(), description || '', color || '#3b82f6', Number(params.id));

    const dashboard = db.prepare(`
      SELECT d.*, u.username as creator_name
      FROM dashboards d LEFT JOIN users u ON d.created_by = u.id
      WHERE d.id = ?
    `).get(Number(params.id));

    return NextResponse.json({ success: true, data: dashboard });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getTokenFromRequest(request);
  if (!session) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  if (session.role !== 'admin') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });

  try {
    const db = getDb();
    db.prepare('DELETE FROM dashboards WHERE id = ?').run(Number(params.id));
    return NextResponse.json({ success: true, message: 'Dashboard deleted' });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
