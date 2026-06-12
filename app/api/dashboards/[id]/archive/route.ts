import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getTokenFromRequest } from '@/lib/auth';

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getTokenFromRequest(request);
  if (!session) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  if (session.role !== 'admin') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });

  try {
    const db = getDb();
    const dashboard = db.prepare('SELECT * FROM dashboards WHERE id = ?').get(Number(params.id)) as {
      is_archived: number
    } | undefined;

    if (!dashboard) return NextResponse.json({ success: false, error: 'Dashboard not found' }, { status: 404 });

    const newArchiveState = dashboard.is_archived === 1 ? 0 : 1;
    db.prepare(`
      UPDATE dashboards SET is_archived = ?, updated_at = datetime('now') WHERE id = ?
    `).run(newArchiveState, Number(params.id));

    return NextResponse.json({
      success: true,
      message: newArchiveState === 1 ? 'Dashboard archived' : 'Dashboard unarchived',
      data: { is_archived: newArchiveState },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
