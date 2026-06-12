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

    const year = searchParams.get('year') || new Date().getFullYear().toString();
    const month = searchParams.get('month') || '';
    const quarter = searchParams.get('quarter') || '';
    const semester = searchParams.get('semester') || '';

    const db = getDb();
    const params: (string | number)[] = [dashboardId];
    let monthFilter = `strftime('%Y', dt.month || '-01') = ?`;
    params.push(year);

    if (month) {
      monthFilter += ` AND strftime('%m', dt.month || '-01') = ?`;
      params.push(month);
    } else if (quarter) {
      const qMonths: Record<string, string[]> = {
        Q1: ['01','02','03'], Q2: ['04','05','06'],
        Q3: ['07','08','09'], Q4: ['10','11','12']
      };
      const months = qMonths[quarter];
      if (months) {
        monthFilter += ` AND strftime('%m', dt.month || '-01') IN (${months.map(() => '?').join(',')})`;
        params.push(...months);
      }
    } else if (semester) {
      const sMonths: Record<string, string[]> = {
        S1: ['01','02','03','04','05','06'],
        S2: ['07','08','09','10','11','12']
      };
      const months = sMonths[semester];
      if (months) {
        monthFilter += ` AND strftime('%m', dt.month || '-01') IN (${months.map(() => '?').join(',')})`;
        params.push(...months);
      }
    }

    const rows = db.prepare(`
      SELECT 
        dt.month,
        SUM(dt.target) as target,
        SUM(dt.actual) as actual,
        CASE WHEN SUM(dt.target) > 0 THEN ROUND(CAST(SUM(dt.actual) AS REAL) / SUM(dt.target) * 100, 1) ELSE 0 END as achievement
      FROM delivery_target dt
      WHERE dt.dashboard_id = ? AND ${monthFilter}
      GROUP BY dt.month
      ORDER BY dt.month ASC
    `).all(...params);

    return NextResponse.json({ success: true, data: rows });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
