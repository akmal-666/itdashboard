'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, Line, ComposedChart
} from 'recharts';
import { useFilterStore } from '@/components/providers/FilterContext';
import { getMonthLabel } from '@/lib/utils';

interface Props {
  dashboardId: number;
  refreshKey?: number;
}

export function ResourceUtilization({ dashboardId, refreshKey }: Props) {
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
      });
      const res = await fetch(`/api/charts/resource-utilization?${params}`);
      const json = await res.json();
      if (json.success) {
        const formatted = json.data.map((d: any) => ({
          ...d,
          month: getMonthLabel(d.month),
          utilizationPct: d.utilization,
        }));
        setData(formatted);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [dashboardId, filters.year, filters.quarter, filters.semester, filters.month, refreshKey]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-lg text-xs">
        <p className="font-semibold text-slate-800 mb-2">{label}</p>
        {payload.map((p: any) => (
          <div key={p.name} className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color || p.fill }} />
            <span className="text-slate-600">{p.name}:</span>
            <span className="font-medium">{p.value}{p.name === 'Utilization %' ? '%' : ' MD'}</span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">Resource Utilization</h3>
          <p className="text-xs text-slate-400 mt-0.5">Capacity vs Actual MD per month</p>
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
          <ComposedChart data={data} margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 10, fill: '#64748b' }}
              axisLine={{ stroke: '#e2e8f0' }}
              tickLine={false}
            />
            <YAxis
              yAxisId="left"
              tick={{ fontSize: 10, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              domain={[0, 100]}
              tick={{ fontSize: 10, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v}%`}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
            <Legend formatter={(v) => <span style={{ fontSize: 10, color: '#475569' }}>{v}</span>} iconSize={8} />
            <Bar yAxisId="left" dataKey="totalCapacity" name="Capacity MD" fill="#e0e7ff" radius={[3, 3, 0, 0]} />
            <Bar yAxisId="left" dataKey="totalActual" name="Actual MD" fill="#6366f1" radius={[3, 3, 0, 0]} />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="utilization"
              name="Utilization %"
              stroke="#f59e0b"
              strokeWidth={2}
              dot={{ r: 3, fill: '#f59e0b' }}
              activeDot={{ r: 5 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
