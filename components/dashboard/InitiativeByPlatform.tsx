'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, Cell
} from 'recharts';
import { useFilterStore } from '@/components/providers/FilterContext';

interface Props {
  dashboardId: number;
  refreshKey?: number;
  onPlatformClick?: (platform: string) => void;
}

const COLORS = {
  completed: '#10b981',
  inProgress: '#3b82f6',
  backlog: '#94a3b8',
  onHold: '#f59e0b',
  cancelled: '#ef4444',
};

export function InitiativeByPlatform({ dashboardId, refreshKey, onPlatformClick }: Props) {
  const filters = useFilterStore();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        dashboardId: String(dashboardId),
        year: filters.year,
        quarter: filters.quarter,
        semester: filters.semester,
        month: filters.month,
        status: filters.status,
        pic: filters.pic,
        category: filters.category,
      });
      const res = await fetch(`/api/charts/initiative-by-platform?${params}`);
      const json = await res.json();
      if (json.success) setData(json.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [dashboardId, filters.year, filters.quarter, filters.semester, filters.month,
    filters.status, filters.pic, filters.category, refreshKey]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    const total = payload.reduce((s: number, p: any) => s + (p.value || 0), 0);
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-lg text-xs">
        <p className="font-semibold text-slate-800 mb-2">{label}</p>
        {payload.map((p: any) => (
          <div key={p.name} className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: p.fill }} />
            <span className="text-slate-600">{p.name}:</span>
            <span className="font-medium">{p.value}</span>
          </div>
        ))}
        <div className="mt-1 pt-1 border-t border-slate-100 flex justify-between">
          <span className="text-slate-500">Total:</span>
          <span className="font-bold">{total}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">Initiative by Platform</h3>
          <p className="text-xs text-slate-400 mt-0.5">Status breakdown per platform</p>
        </div>
      </div>

      {loading ? (
        <div className="h-56 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : data.length === 0 ? (
        <div className="h-56 flex items-center justify-center">
          <p className="text-sm text-slate-400">No data available</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data} margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis
              dataKey="platform"
              tick={{ fontSize: 10, fill: '#64748b' }}
              axisLine={{ stroke: '#e2e8f0' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 10, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
            <Legend
              formatter={(v) => <span style={{ fontSize: 10, color: '#475569' }}>{v}</span>}
              iconSize={8}
            />
            <Bar dataKey="completed" name="Completed" stackId="a" fill={COLORS.completed} radius={[0, 0, 0, 0]}
              onClick={(d) => onPlatformClick?.(d.platform)} style={{ cursor: onPlatformClick ? 'pointer' : 'default' }}
            />
            <Bar dataKey="inProgress" name="In Progress" stackId="a" fill={COLORS.inProgress}
              onClick={(d) => onPlatformClick?.(d.platform)} style={{ cursor: onPlatformClick ? 'pointer' : 'default' }}
            />
            <Bar dataKey="backlog" name="Backlog" stackId="a" fill={COLORS.backlog}
              onClick={(d) => onPlatformClick?.(d.platform)} style={{ cursor: onPlatformClick ? 'pointer' : 'default' }}
            />
            <Bar dataKey="onHold" name="On Hold" stackId="a" fill={COLORS.onHold}
              onClick={(d) => onPlatformClick?.(d.platform)} style={{ cursor: onPlatformClick ? 'pointer' : 'default' }}
            />
            <Bar dataKey="cancelled" name="Cancelled" stackId="a" fill={COLORS.cancelled} radius={[3, 3, 0, 0]}
              onClick={(d) => onPlatformClick?.(d.platform)} style={{ cursor: onPlatformClick ? 'pointer' : 'default' }}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
