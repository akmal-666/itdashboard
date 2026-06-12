import { NextRequest, NextResponse } from 'next/server';
import { getDb, buildRequirementFilters } from '@/lib/db';
import { getTokenFromRequest } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const session = await getTokenFromRequest(request);
  if (!session) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

  try {
    const { searchParams } = new URL(request.url);
    const dashboardId = Number(searchParams.get('dashboardId'));
    if (!dashboardId) return NextResponse.json({ success: false, error: 'dashboardId required' }, { status: 400 });

    const filters: Record<string, string> = {
      year: searchParams.get('year') || '',
      quarter: searchParams.get('quarter') || '',
      semester: searchParams.get('semester') || '',
      month: searchParams.get('month') || '',
      platform: '',
      status: searchParams.get('status') || '',
      pic: searchParams.get('pic') || '',
      category: searchParams.get('category') || '',
    };

    const db = getDb();
    const { conditions, params } = buildRequirementFilters(filters, dashboardId);
    const whereClause = conditions.join(' AND ');

    const rows = db.prepare(`
      SELECT 
        platform,
        COUNT(*) as count,
        SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) as inProgress,
        SUM(CASE WHEN status = 'Backlog' THEN 1 ELSE 0 END) as backlog,
        SUM(CASE WHEN status = 'On Hold' THEN 1 ELSE 0 END) as onHold,
        SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) as cancelled
      FROM requirements r
      WHERE ${whereClause} AND platform != ''
      GROUP BY platform
      ORDER BY count DESC
    `).all(...params);

    return NextResponse.json({ success: true, data: rows });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
