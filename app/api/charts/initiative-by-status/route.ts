import { NextRequest, NextResponse } from 'next/server';
import { getDb, buildRequirementFilters } from '@/lib/db';
import { getTokenFromRequest } from '@/lib/auth';
import { STATUS_COLORS } from '@/lib/utils';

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
      platform: searchParams.get('platform') || '',
      status: '',
      pic: searchParams.get('pic') || '',
      category: searchParams.get('category') || '',
    };

    const db = getDb();
    const { conditions, params } = buildRequirementFilters(filters, dashboardId);
    const whereClause = conditions.join(' AND ');

    const rows = db.prepare(`
      SELECT status, COUNT(*) as value
      FROM requirements r
      WHERE ${whereClause}
      GROUP BY status
      ORDER BY value DESC
    `).all(...params) as { status: string; value: number }[];

    const data = rows.map(r => ({
      name: r.status,
      value: r.value,
      color: STATUS_COLORS[r.status] || '#94a3b8',
    }));

    return NextResponse.json({ success: true, data });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
