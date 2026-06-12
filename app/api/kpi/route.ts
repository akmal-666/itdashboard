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

    const db = getDb();
    const { conditions, params } = buildRequirementFilters(filters, dashboardId);
    const whereClause = conditions.join(' AND ');

    const stats = db.prepare(`
      SELECT
        COUNT(*) as totalInitiative,
        SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) as inProgress,
        SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN due_date < date('now') AND status NOT IN ('Completed','Cancelled') THEN 1 ELSE 0 END) as overdue,
        ROUND(AVG(progress), 1) as avgProgress,
        COALESCE(SUM(planned_md), 0) as plannedMD,
        COALESCE(SUM(actual_md), 0) as actualMD,
        COALESCE(SUM(planned_md) - SUM(actual_md), 0) as mdVariance
      FROM requirements r
      WHERE ${whereClause}
    `).get(...params) as {
      totalInitiative: number;
      inProgress: number;
      completed: number;
      overdue: number;
      avgProgress: number;
      plannedMD: number;
      actualMD: number;
      mdVariance: number;
    };

    const achievementPercent = stats.totalInitiative > 0
      ? Math.round((stats.completed / stats.totalInitiative) * 100)
      : 0;

    // Delivery health: average of (actual/target) for delivery targets
    const deliveryHealth = (() => {
      let dtConditions = ['dashboard_id = ?'];
      let dtParams: (string | number)[] = [dashboardId];

      if (filters.year) {
        dtConditions.push(`strftime('%Y', month || '-01') = ?`);
        dtParams.push(filters.year);
      }
      if (filters.month) {
        dtConditions.push(`strftime('%m', month || '-01') = ?`);
        dtParams.push(filters.month);
      }

      const deliveryStats = db.prepare(`
        SELECT COALESCE(SUM(target), 0) as total_target, COALESCE(SUM(actual), 0) as total_actual
        FROM delivery_target
        WHERE ${dtConditions.join(' AND ')}
      `).get(...dtParams) as { total_target: number; total_actual: number };

      if (!deliveryStats || deliveryStats.total_target === 0) return 100;
      return Math.min(100, Math.round((deliveryStats.total_actual / deliveryStats.total_target) * 100));
    })();

    return NextResponse.json({
      success: true,
      data: {
        totalInitiative: stats.totalInitiative || 0,
        inProgress: stats.inProgress || 0,
        completed: stats.completed || 0,
        overdue: stats.overdue || 0,
        achievementPercent,
        plannedMD: Math.round(stats.plannedMD || 0),
        actualMD: Math.round(stats.actualMD || 0),
        mdVariance: Math.round(stats.mdVariance || 0),
        deliveryHealth,
      },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
