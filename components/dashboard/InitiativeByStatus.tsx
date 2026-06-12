'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { useFilterStore } from '@/components/providers/FilterContext';
import { StatusChartData } from '@/types';

interface Props {
  dashboardId: number;
  refreshKey?: number;
  onStatusClick?: (status: string) => void;
}

const RADIAN = Math.PI / 180;
const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
  if (percent < 0.05) return null;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  return (
    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight="bold">
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

export function InitiativeByStatus({ dashboardId, refreshKey, onStatusClick }: Props) {
  const filters = useFilterStore();
  const [data, setData] = useState<StatusChartData[]>([]);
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
        platform: filters.platform,
        pic: filters.pic,
        category: filters.category,
      });
      const res = await fetch(`/api/charts/initiative-by-status?${params}`);
      const json = await res.json();
      if (json.success) setData(json.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [dashboardId, filters.year, filters.quarter, filters.semester, filters.month,
    filters.platform, filters.pic, filters.category, refreshKey]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">Initiative by Status</h3>
          <p className="text-xs text-slate-400 mt-0.5">Distribution overview</p>
        </div>
        <span className="text-xs bg-slate-100 text-slate-600 rounded-full px-2 py-1 font-medium">
          {total} total
        </span>
      </div>

      {loading ? (
        <div className="h-52 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : data.length === 0 ? (
        <div className="h-52 flex items-center justify-center">
          <p className="text-sm text-slate-400">No data available</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={80}
              paddingAngle={2}
              dataKey="value"
              labelLine={false}
              label={renderCustomLabel}
              onClick={(entry) => onStatusClick?.(entry.name)}
              style={{ cursor: onStatusClick ? 'pointer' : 'default' }}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number, name: string) => [
                `${value} (${total > 0 ? ((value / total) * 100).toFixed(1) : 0}%)`,
                name
              ]}
              contentStyle={{
                borderRadius: '8px', border: '1px solid #e2e8f0',
                fontSize: '12px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'
              }}
            />
            <Legend
              formatter={(value) => <span style={{ fontSize: 11, color: '#475569' }}>{value}</span>}
              iconType="circle"
              iconSize={8}
            />
          </PieChart>
        </ResponsiveContainer>
      )}

      {/* Status legend with counts */}
      {!loading && data.length > 0 && (
        <div className="mt-3 space-y-1.5">
          {data.map((item) => (
            <div
              key={item.name}
              className="flex items-center justify-between cursor-pointer hover:bg-slate-50 rounded px-1 py-0.5 transition-colors"
              onClick={() => onStatusClick?.(item.name)}
            >
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                <span className="text-xs text-slate-600">{item.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-800">{item.value}</span>
                <span className="text-xs text-slate-400">
                  {total > 0 ? `${((item.value / total) * 100).toFixed(0)}%` : '0%'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
