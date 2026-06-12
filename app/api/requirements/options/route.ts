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
    const pics = (db.prepare('SELECT DISTINCT pic FROM requirements WHERE dashboard_id = ? AND pic != "" ORDER BY pic').all(dashboardId) as { pic: string }[]).map(r => r.pic);
    const categories = (db.prepare('SELECT DISTINCT category FROM requirements WHERE dashboard_id = ? AND category != "" ORDER BY category').all(dashboardId) as { category: string }[]).map(r => r.category);

    return NextResponse.json({ success: true, data: { pics, categories } });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
