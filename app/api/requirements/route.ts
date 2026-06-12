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
      platform: searchParams.get('platform') || '',
      status: searchParams.get('status') || '',
      pic: searchParams.get('pic') || '',
      category: searchParams.get('category') || '',
    };

    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '25');
    const sortBy = searchParams.get('sortBy') || 'req_id';
    const sortDir = searchParams.get('sortDir') === 'desc' ? 'DESC' : 'ASC';

    const allowedSort = ['req_id', 'title', 'category', 'platform', 'pic', 'status', 'progress', 'start_date', 'due_date', 'planned_md', 'actual_md'];
    const safeSort = allowedSort.includes(sortBy) ? sortBy : 'req_id';

    const db = getDb();
    const { conditions, params } = buildRequirementFilters(filters, dashboardId);
    const whereClause = conditions.join(' AND ');

    const total = (db.prepare(`SELECT COUNT(*) as count FROM requirements r WHERE ${whereClause}`).get(...params) as { count: number }).count;

    const offset = (page - 1) * pageSize;
    const rows = db.prepare(`
      SELECT r.*, 
        (r.planned_md - r.actual_md) as variance,
        CASE WHEN r.due_date < date('now') AND r.status NOT IN ('Completed', 'Cancelled') THEN 1 ELSE 0 END as is_overdue
      FROM requirements r
      WHERE ${whereClause}
      ORDER BY r.${safeSort} ${sortDir}
      LIMIT ? OFFSET ?
    `).all(...params, pageSize, offset);

    return NextResponse.json({
      success: true,
      data: rows,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

// GET distinct filter options
export async function OPTIONS(request: NextRequest) {
  const session = await getTokenFromRequest(request);
  if (!session) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

  try {
    const { searchParams } = new URL(request.url);
    const dashboardId = Number(searchParams.get('dashboardId'));
    if (!dashboardId) return NextResponse.json({ success: false, error: 'dashboardId required' }, { status: 400 });

    const db = getDb();
    const pics = db.prepare('SELECT DISTINCT pic FROM requirements WHERE dashboard_id = ? AND pic != "" ORDER BY pic').all(dashboardId).map((r: any) => r.pic);
    const categories = db.prepare('SELECT DISTINCT category FROM requirements WHERE dashboard_id = ? AND category != "" ORDER BY category').all(dashboardId).map((r: any) => r.category);

    return NextResponse.json({ success: true, data: { pics, categories } });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
