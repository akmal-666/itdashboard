'use client';

import { useEffect, useState } from 'react';
import { Filter, X, ChevronDown } from 'lucide-react';
import { useFilterStore } from '@/components/providers/FilterContext';
import { PLATFORMS, REQUIREMENT_STATUSES, MONTHS, QUARTERS, SEMESTERS } from '@/types';
import { cn } from '@/lib/utils';

interface GlobalFilterPanelProps {
  dashboardId: number;
}

const YEARS = ['2023', '2024', '2025', '2026'];

export function GlobalFilterPanel({ dashboardId }: GlobalFilterPanelProps) {
  const filters = useFilterStore();
  const activeCount = filters.getActiveFilterCount();
  const [picOptions, setPicOptions] = useState<string[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<string[]>([]);

  useEffect(() => {
    fetch(`/api/requirements/options?dashboardId=${dashboardId}`)
      .then(r => r.json())
      .then(data => {
        if (data.success) {
          setPicOptions(data.data.pics || []);
          setCategoryOptions(data.data.categories || []);
        }
      })
      .catch(() => {});
  }, [dashboardId]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
          <Filter className="w-4 h-4 text-blue-500" />
          <span>Filters</span>
          {activeCount > 0 && (
            <span className="bg-blue-100 text-blue-700 text-xs font-bold rounded-full px-1.5 py-0.5 min-w-[1.25rem] text-center">
              {activeCount}
            </span>
          )}
        </div>

        <div className="w-px h-5 bg-slate-200" />

        {/* Year */}
        <FilterSelect
          label="Year"
          value={filters.year}
          onChange={(v) => filters.setFilter('year', v)}
          options={YEARS.map(y => ({ value: y, label: y }))}
          placeholder="All Years"
        />

        {/* Quarter */}
        <FilterSelect
          label="Quarter"
          value={filters.quarter}
          onChange={(v) => filters.setFilter('quarter', v)}
          options={QUARTERS.map(q => ({ value: q, label: q }))}
          placeholder="All Quarters"
        />

        {/* Semester */}
        <FilterSelect
          label="Semester"
          value={filters.semester}
          onChange={(v) => filters.setFilter('semester', v)}
          options={SEMESTERS.map(s => ({ value: s, label: s }))}
          placeholder="All Semesters"
        />

        {/* Month */}
        <FilterSelect
          label="Month"
          value={filters.month}
          onChange={(v) => filters.setFilter('month', v)}
          options={MONTHS.map(m => ({ value: m.value, label: m.label }))}
          placeholder="All Months"
        />

        {/* Platform */}
        <FilterSelect
          label="Platform"
          value={filters.platform}
          onChange={(v) => filters.setFilter('platform', v)}
          options={PLATFORMS.map(p => ({ value: p, label: p }))}
          placeholder="All Platforms"
        />

        {/* Status */}
        <FilterSelect
          label="Status"
          value={filters.status}
          onChange={(v) => filters.setFilter('status', v)}
          options={REQUIREMENT_STATUSES.map(s => ({ value: s, label: s }))}
          placeholder="All Statuses"
        />

        {/* PIC */}
        {picOptions.length > 0 && (
          <FilterSelect
            label="PIC"
            value={filters.pic}
            onChange={(v) => filters.setFilter('pic', v)}
            options={picOptions.map(p => ({ value: p, label: p }))}
            placeholder="All PICs"
          />
        )}

        {/* Category */}
        {categoryOptions.length > 0 && (
          <FilterSelect
            label="Category"
            value={filters.category}
            onChange={(v) => filters.setFilter('category', v)}
            options={categoryOptions.map(c => ({ value: c, label: c }))}
            placeholder="All Categories"
          />
        )}

        {/* Active filter badges */}
        {activeCount > 0 && (
          <>
            <div className="w-px h-5 bg-slate-200" />
            <button
              onClick={filters.resetFilters}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-red-500 transition-colors px-2 py-1 rounded-lg hover:bg-red-50 border border-transparent hover:border-red-200"
            >
              <X className="w-3 h-3" />
              Reset Filters
            </button>
          </>
        )}
      </div>

      {/* Active filter badges row */}
      {activeCount > 0 && (
        <div className="flex items-center gap-2 mt-3 flex-wrap">
          {filters.quarter && <ActiveBadge label="Quarter" value={filters.quarter} onRemove={() => filters.setFilter('quarter', '')} />}
          {filters.semester && <ActiveBadge label="Semester" value={filters.semester} onRemove={() => filters.setFilter('semester', '')} />}
          {filters.month && <ActiveBadge label="Month" value={MONTHS.find(m => m.value === filters.month)?.label || filters.month} onRemove={() => filters.setFilter('month', '')} />}
          {filters.platform && <ActiveBadge label="Platform" value={filters.platform} onRemove={() => filters.setFilter('platform', '')} />}
          {filters.status && <ActiveBadge label="Status" value={filters.status} onRemove={() => filters.setFilter('status', '')} />}
          {filters.pic && <ActiveBadge label="PIC" value={filters.pic} onRemove={() => filters.setFilter('pic', '')} />}
          {filters.category && <ActiveBadge label="Category" value={filters.category} onRemove={() => filters.setFilter('category', '')} />}
        </div>
      )}
    </div>
  );
}

function FilterSelect({
  label, value, onChange, options, placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'appearance-none text-sm pl-3 pr-7 py-1.5 rounded-lg border transition-all cursor-pointer outline-none',
          value
            ? 'border-blue-400 bg-blue-50 text-blue-700 font-medium'
            : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
        )}
      >
        <option value="">{placeholder}</option>
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400 pointer-events-none" />
    </div>
  );
}

function ActiveBadge({ label, value, onRemove }: { label: string; value: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 bg-blue-100 text-blue-700 text-xs font-medium px-2.5 py-1 rounded-full border border-blue-200">
      <span className="text-blue-500">{label}:</span>
      {value}
      <button onClick={onRemove} className="hover:text-blue-900 transition-colors ml-0.5">
        <X className="w-3 h-3" />
      </button>
    </span>
  );
}
