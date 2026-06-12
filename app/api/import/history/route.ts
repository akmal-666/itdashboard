import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getTokenFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const session = await getTokenFromRequest(request);
  if (!session) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

  try {
    const { searchParams } = new URL(request.url);
    const dashboardId = Number(searchParams.get('dashboardId'));
    if (!dashboardId) return NextResponse.json({ success: false, error: 'dashboardId required' }, { status: 400 });

    const db = getDb();
    const history = db.prepare(`
      SELECT h.*, u.username as importer_name
      FROM import_history h
      LEFT JOIN users u ON h.imported_by = u.id
      WHERE h.dashboard_id = ?
      ORDER BY h.created_at DESC
      LIMIT 50
    `).all(dashboardId);

    return NextResponse.json({ success: true, data: history });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
