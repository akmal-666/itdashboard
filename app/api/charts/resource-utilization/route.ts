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

    let monthCondition = `strftime('%Y', rc.month || '-01') = ?`;
    const monthParams: (string | number)[] = [dashboardId, year];

    if (month) {
      monthCondition += ` AND strftime('%m', rc.month || '-01') = ?`;
      monthParams.push(month);
    } else if (quarter) {
      const qMonths: Record<string, string[]> = {
        Q1: ['01','02','03'], Q2: ['04','05','06'],
        Q3: ['07','08','09'], Q4: ['10','11','12']
      };
      const months = qMonths[quarter];
      if (months) {
        monthCondition += ` AND strftime('%m', rc.month || '-01') IN (${months.map(() => '?').join(',')})`;
        monthParams.push(...months);
      }
    } else if (semester) {
      const sMonths: Record<string, string[]> = {
        S1: ['01','02','03','04','05','06'],
        S2: ['07','08','09','10','11','12']
      };
      const months = sMonths[semester];
      if (months) {
        monthCondition += ` AND strftime('%m', rc.month || '-01') IN (${months.map(() => '?').join(',')})`;
        monthParams.push(...months);
      }
    }

    const rows = db.prepare(`
      SELECT rc.month, rc.team, rc.capacity_md,
        COALESCE((
          SELECT SUM(r.actual_md)
          FROM requirements r
          WHERE r.dashboard_id = rc.dashboard_id
            AND r.pic LIKE '%' || rc.team || '%'
            AND strftime('%Y-%m', r.start_date) = rc.month
        ), 0) as actual_md
      FROM resource_capacity rc
      WHERE rc.dashboard_id = ? AND ${monthCondition}
      ORDER BY rc.month ASC, rc.team ASC
    `).all(...[dashboardId, ...monthParams.slice(1)]);

    // Group by month for chart
    const byMonth: Record<string, Record<string, { capacity: number; actual: number }>> = {};
    for (const row of rows as any[]) {
      if (!byMonth[row.month]) byMonth[row.month] = {};
      byMonth[row.month][row.team] = {
        capacity: row.capacity_md,
        actual: row.actual_md,
      };
    }

    // Get all teams
    const teamSet = new Set<string>((rows as any[]).map(r => r.team));
    const teams = Array.from(teamSet).sort();

    // Build aggregated data per month
    const data = Object.entries(byMonth).map(([month, teams_data]) => {
      const entry: Record<string, number | string> = { month };
      let totalCapacity = 0;
      let totalActual = 0;
      for (const [team, vals] of Object.entries(teams_data)) {
        entry[`${team}_capacity`] = vals.capacity;
        entry[`${team}_actual`] = vals.actual;
        totalCapacity += vals.capacity;
        totalActual += vals.actual;
      }
      entry.totalCapacity = totalCapacity;
      entry.totalActual = totalActual;
      entry.utilization = totalCapacity > 0 ? Math.round((totalActual / totalCapacity) * 100) : 0;
      return entry;
    });

    return NextResponse.json({ success: true, data, teams });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
