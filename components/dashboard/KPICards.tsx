'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  Target, TrendingUp, CheckCircle2, AlertTriangle, Percent,
  Calendar, Clock, TrendingDown, Activity, Loader2
} from 'lucide-react';
import { useFilterStore } from '@/components/providers/FilterContext';
import { KPIData } from '@/types';
import { cn } from '@/lib/utils';

interface KPICardsProps {
  dashboardId: number;
  refreshKey?: number;
}

const defaultKPI: KPIData = {
  totalInitiative: 0, inProgress: 0, completed: 0, overdue: 0,
  achievementPercent: 0, plannedMD: 0, actualMD: 0, mdVariance: 0, deliveryHealth: 0,
};

export function KPICards({ dashboardId, refreshKey }: KPICardsProps) {
  const filters = useFilterStore();
  const [kpi, setKpi] = useState<KPIData>(defaultKPI);
  const [loading, setLoading] = useState(true);

  const fetchKPI = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        dashboardId: String(dashboardId),
        year: filters.year,
        quarter: filters.quarter,
        semester: filters.semester,
        month: filters.month,
        platform: filters.platform,
        status: filters.status,
        pic: filters.pic,
        category: filters.category,
      });
      const res = await fetch(`/api/kpi?${params}`);
      const data = await res.json();
      if (data.success) setKpi(data.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [dashboardId, filters.year, filters.quarter, filters.semester, filters.month,
    filters.platform, filters.status, filters.pic, filters.category, refreshKey]);

  useEffect(() => { fetchKPI(); }, [fetchKPI]);

  const cards = [
    {
      label: 'Total Initiative',
      value: kpi.totalInitiative,
      icon: Target,
      color: 'blue',
      bg: 'bg-blue-50',
      iconBg: 'bg-blue-100',
      iconColor: 'text-blue-600',
      valueColor: 'text-blue-700',
      format: 'number',
    },
    {
      label: 'In Progress',
      value: kpi.inProgress,
      icon: TrendingUp,
      color: 'amber',
      bg: 'bg-amber-50',
      iconBg: 'bg-amber-100',
      iconColor: 'text-amber-600',
      valueColor: 'text-amber-700',
      format: 'number',
      sub: kpi.totalInitiative > 0 ? `${Math.round((kpi.inProgress / kpi.totalInitiative) * 100)}% of total` : '',
    },
    {
      label: 'Completed',
      value: kpi.completed,
      icon: CheckCircle2,
      color: 'green',
      bg: 'bg-green-50',
      iconBg: 'bg-green-100',
      iconColor: 'text-green-600',
      valueColor: 'text-green-700',
      format: 'number',
      sub: kpi.totalInitiative > 0 ? `${Math.round((kpi.completed / kpi.totalInitiative) * 100)}% of total` : '',
    },
    {
      label: 'Overdue',
      value: kpi.overdue,
      icon: AlertTriangle,
      color: 'red',
      bg: 'bg-red-50',
      iconBg: 'bg-red-100',
      iconColor: 'text-red-600',
      valueColor: 'text-red-700',
      format: 'number',
      urgent: kpi.overdue > 0,
    },
    {
      label: 'Achievement',
      value: kpi.achievementPercent,
      icon: Percent,
      color: 'purple',
      bg: 'bg-purple-50',
      iconBg: 'bg-purple-100',
      iconColor: 'text-purple-600',
      valueColor: 'text-purple-700',
      format: 'percent',
      sub: `${kpi.completed} / ${kpi.totalInitiative} completed`,
    },
    {
      label: 'Planned MD',
      value: kpi.plannedMD,
      icon: Calendar,
      color: 'indigo',
      bg: 'bg-indigo-50',
      iconBg: 'bg-indigo-100',
      iconColor: 'text-indigo-600',
      valueColor: 'text-indigo-700',
      format: 'number',
      sub: 'Man-days planned',
    },
    {
      label: 'Actual MD',
      value: kpi.actualMD,
      icon: Clock,
      color: 'cyan',
      bg: 'bg-cyan-50',
      iconBg: 'bg-cyan-100',
      iconColor: 'text-cyan-600',
      valueColor: 'text-cyan-700',
      format: 'number',
      sub: 'Man-days utilized',
    },
    {
      label: 'MD Variance',
      value: kpi.mdVariance,
      icon: kpi.mdVariance >= 0 ? TrendingDown : TrendingUp,
      color: kpi.mdVariance >= 0 ? 'orange' : 'red',
      bg: kpi.mdVariance >= 0 ? 'bg-orange-50' : 'bg-red-50',
      iconBg: kpi.mdVariance >= 0 ? 'bg-orange-100' : 'bg-red-100',
      iconColor: kpi.mdVariance >= 0 ? 'text-orange-600' : 'text-red-600',
      valueColor: kpi.mdVariance >= 0 ? 'text-orange-700' : 'text-red-700',
      format: 'variance',
      sub: kpi.mdVariance >= 0 ? 'Under budget' : 'Over budget',
    },
    {
      label: 'Delivery Health',
      value: kpi.deliveryHealth,
      icon: Activity,
      color: kpi.deliveryHealth >= 80 ? 'green' : kpi.deliveryHealth >= 60 ? 'amber' : 'red',
      bg: kpi.deliveryHealth >= 80 ? 'bg-green-50' : kpi.deliveryHealth >= 60 ? 'bg-amber-50' : 'bg-red-50',
      iconBg: kpi.deliveryHealth >= 80 ? 'bg-green-100' : kpi.deliveryHealth >= 60 ? 'bg-amber-100' : 'bg-red-100',
      iconColor: kpi.deliveryHealth >= 80 ? 'text-green-600' : kpi.deliveryHealth >= 60 ? 'text-amber-600' : 'text-red-600',
      valueColor: kpi.deliveryHealth >= 80 ? 'text-green-700' : kpi.deliveryHealth >= 60 ? 'text-amber-700' : 'text-red-700',
      format: 'percent',
      sub: kpi.deliveryHealth >= 80 ? 'On track' : kpi.deliveryHealth >= 60 ? 'At risk' : 'Behind',
    },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-3 lg:grid-cols-4 xl:grid-cols-9 gap-3">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="bg-white rounded-xl border border-slate-200 p-4 animate-pulse">
            <div className="h-3 bg-slate-200 rounded mb-3 w-16" />
            <div className="h-7 bg-slate-200 rounded w-12" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 lg:grid-cols-3 xl:grid-cols-9 gap-3">
      {cards.map((card) => {
        const Icon = card.icon;
        const displayValue = card.format === 'percent'
          ? `${card.value}%`
          : card.format === 'variance'
          ? `${card.value >= 0 ? '+' : ''}${card.value}`
          : card.value.toLocaleString();

        return (
          <div
            key={card.label}
            className={cn(
              'bg-white rounded-xl border border-slate-200 p-4 hover:shadow-md transition-all duration-200',
              card.urgent && 'border-red-200 shadow-sm shadow-red-100 animate-pulse-subtle'
            )}
          >
            <div className="flex items-start justify-between mb-3">
              <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', card.iconBg)}>
                <Icon className={cn('w-4 h-4', card.iconColor)} />
              </div>
              {card.urgent && (
                <span className="text-[10px] bg-red-100 text-red-600 rounded-full px-1.5 py-0.5 font-bold">!</span>
              )}
            </div>
            <div className={cn('text-2xl font-bold leading-none mb-1', card.valueColor)}>
              {displayValue}
            </div>
            <div className="text-xs font-medium text-slate-600 leading-tight">{card.label}</div>
            {card.sub && (
              <div className="text-[10px] text-slate-400 mt-1 leading-tight">{card.sub}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
