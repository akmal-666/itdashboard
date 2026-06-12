'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { useFilterStore } from '@/components/providers/FilterContext';
import { getMonthLabel } from '@/lib/utils';

interface Props {
  dashboardId: number;
  refreshKey?: number;
}

export function DeliveryTimeline({ dashboardId, refreshKey }: Props) {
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
      const res = await fetch(`/api/charts/delivery-timeline?${params}`);
      const json = await res.json();
      if (json.success) {
        const formatted = json.data.map((d: any) => ({
          ...d,
          month: getMonthLabel(d.month),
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
            <span className="font-medium">{p.value}{p.name === 'Achievement %' ? '%' : ''}</span>
          </div>
        ))}
      </div>
    );
  };

  const totalTarget = data.reduce((s, d) => s + (d.target || 0), 0);
  const totalActual = data.reduce((s, d) => s + (d.actual || 0), 0);
  const overallAchievement = totalTarget > 0 ? Math.round((totalActual / totalTarget) * 100) : 0;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">Delivery Timeline</h3>
          <p className="text-xs text-slate-400 mt-0.5">Target vs Actual delivery per month</p>
        </div>
        <div className="text-right">
          <div className={`text-sm font-bold ${overallAchievement >= 80 ? 'text-green-600' : overallAchievement >= 60 ? 'text-amber-600' : 'text-red-600'}`}>
            {overallAchievement}%
          </div>
          <div className="text-xs text-slate-400">Overall</div>
        </div>
      </div>

      {loading ? (
        <div className="h-56 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : data.length === 0 ? (
        <div className="h-56 flex items-center justify-center">
          <p className="text-sm text-slate-400">No delivery data available</p>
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
              domain={[0, 120]}
              tick={{ fontSize: 10, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v}%`}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
            <Legend formatter={(v) => <span style={{ fontSize: 10, color: '#475569' }}>{v}</span>} iconSize={8} />
            <Bar yAxisId="left" dataKey="target" name="Target" fill="#dbeafe" radius={[3, 3, 0, 0]} />
            <Bar yAxisId="left" dataKey="actual" name="Actual" fill="#3b82f6" radius={[3, 3, 0, 0]} />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="achievement"
              name="Achievement %"
              stroke="#10b981"
              strokeWidth={2}
              dot={{ r: 3, fill: '#10b981' }}
              activeDot={{ r: 5 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      )}

      {/* Summary row */}
      {!loading && data.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-sm font-bold text-slate-700">{totalTarget}</div>
            <div className="text-[10px] text-slate-400">Total Target</div>
          </div>
          <div>
            <div className="text-sm font-bold text-blue-600">{totalActual}</div>
            <div className="text-[10px] text-slate-400">Total Actual</div>
          </div>
          <div>
            <div className={`text-sm font-bold ${overallAchievement >= 80 ? 'text-green-600' : 'text-amber-600'}`}>
              {overallAchievement}%
            </div>
            <div className="text-[10px] text-slate-400">Achievement</div>
          </div>
        </div>
      )}
    </div>
  );
}
