'use client';

import { useEffect, useState, useCallback } from 'react';
import { ChevronUp, ChevronDown, ChevronsUpDown, Search } from 'lucide-react';
import { useFilterStore } from '@/components/providers/FilterContext';
import { Requirement } from '@/types';
import { formatDate, getStatusColor, cn } from '@/lib/utils';

interface Props {
  dashboardId: number;
  refreshKey?: number;
}

const PAGE_SIZES = [10, 25, 50];

export function RequirementTable({ dashboardId, refreshKey }: Props) {
  const filters = useFilterStore();
  const [data, setData] = useState<Requirement[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortBy, setSortBy] = useState('req_id');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [search, setSearch] = useState('');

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
        status: filters.status,
        pic: filters.pic,
        category: filters.category,
        page: String(page),
        pageSize: String(pageSize),
        sortBy,
        sortDir,
      });
      const res = await fetch(`/api/requirements?${params}`);
      const json = await res.json();
      if (json.success) {
        setData(json.data);
        setTotal(json.total);
        setTotalPages(json.totalPages);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [dashboardId, filters.year, filters.quarter, filters.semester, filters.month,
    filters.platform, filters.status, filters.pic, filters.category,
    page, pageSize, sortBy, sortDir, refreshKey]);

  useEffect(() => {
    setPage(1);
  }, [filters.year, filters.quarter, filters.semester, filters.month,
    filters.platform, filters.status, filters.pic, filters.category]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSort = (col: string) => {
    if (sortBy === col) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(col);
      setSortDir('asc');
    }
    setPage(1);
  };

  const SortIcon = ({ col }: { col: string }) => {
    if (sortBy !== col) return <ChevronsUpDown className="w-3 h-3 text-slate-400" />;
    return sortDir === 'asc' ? <ChevronUp className="w-3 h-3 text-blue-500" /> : <ChevronDown className="w-3 h-3 text-blue-500" />;
  };

  const filteredData = search
    ? data.filter(r =>
        r.req_id.toLowerCase().includes(search.toLowerCase()) ||
        r.title.toLowerCase().includes(search.toLowerCase()) ||
        r.pic.toLowerCase().includes(search.toLowerCase())
      )
    : data;

  const columns = [
    { key: 'req_id', label: 'Req ID', sortable: true, width: 'w-24' },
    { key: 'title', label: 'Title', sortable: true, width: 'min-w-48' },
    { key: 'category', label: 'Category', sortable: true, width: 'w-28' },
    { key: 'platform', label: 'Platform', sortable: true, width: 'w-24' },
    { key: 'pic', label: 'PIC', sortable: true, width: 'w-28' },
    { key: 'status', label: 'Status', sortable: true, width: 'w-28' },
    { key: 'progress', label: 'Progress', sortable: true, width: 'w-28' },
    { key: 'start_date', label: 'Start', sortable: true, width: 'w-24' },
    { key: 'due_date', label: 'Due', sortable: true, width: 'w-24' },
    { key: 'planned_md', label: 'Plan MD', sortable: true, width: 'w-20' },
    { key: 'actual_md', label: 'Actual MD', sortable: true, width: 'w-20' },
    { key: 'variance', label: 'Variance', sortable: false, width: 'w-20' },
  ];

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
      {/* Table Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-100">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">Requirement Details</h3>
          <p className="text-xs text-slate-400 mt-0.5">{total} requirements found</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search..."
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-44"
            />
          </div>
          <select
            value={pageSize}
            onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}
            className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50"
          >
            {PAGE_SIZES.map(s => (
              <option key={s} value={s}>{s} per page</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50">
              {columns.map(col => (
                <th
                  key={col.key}
                  className={cn(
                    'px-3 py-2.5 text-left font-semibold text-slate-600',
                    col.width,
                    col.sortable && 'cursor-pointer hover:bg-slate-100 select-none'
                  )}
                  onClick={() => col.sortable && handleSort(col.key)}
                >
                  <div className="flex items-center gap-1">
                    {col.label}
                    {col.sortable && <SortIcon col={col.key} />}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={12} className="px-3 py-12 text-center">
                  <div className="flex items-center justify-center gap-2 text-slate-400">
                    <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                    Loading...
                  </div>
                </td>
              </tr>
            ) : filteredData.length === 0 ? (
              <tr>
                <td colSpan={12} className="px-3 py-12 text-center text-slate-400">
                  No requirements found
                </td>
              </tr>
            ) : (
              filteredData.map((row, i) => {
                const variance = (row.planned_md || 0) - (row.actual_md || 0);
                const isOverdue = row.is_overdue;
                return (
                  <tr
                    key={row.id}
                    className={cn(
                      'border-b border-slate-50 hover:bg-slate-50 transition-colors',
                      isOverdue && 'bg-red-50/40'
                    )}
                  >
                    <td className="px-3 py-2.5 font-mono text-blue-600 font-medium">{row.req_id}</td>
                    <td className="px-3 py-2.5">
                      <div className="max-w-xs">
                        <div className="font-medium text-slate-800 truncate" title={row.title}>{row.title}</div>
                        {isOverdue && (
                          <span className="text-[10px] text-red-500 font-medium">⚠ Overdue</span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{row.category || '-'}</td>
                    <td className="px-3 py-2.5">
                      <span className="bg-slate-100 text-slate-600 rounded px-1.5 py-0.5 font-medium">
                        {row.platform || '-'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 truncate max-w-[7rem]">{row.pic || '-'}</td>
                    <td className="px-3 py-2.5">
                      <span className={cn('px-2 py-0.5 rounded-full border text-[10px] font-semibold', getStatusColor(row.status))}>
                        {row.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden" style={{ minWidth: 40 }}>
                          <div
                            className="h-full rounded-full progress-bar"
                            style={{
                              width: `${row.progress}%`,
                              backgroundColor: row.progress === 100 ? '#10b981' : row.progress >= 70 ? '#3b82f6' : row.progress >= 30 ? '#f59e0b' : '#94a3b8'
                            }}
                          />
                        </div>
                        <span className="text-slate-600 w-8 text-right">{row.progress}%</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-500">{formatDate(row.start_date)}</td>
                    <td className={cn('px-3 py-2.5', isOverdue ? 'text-red-500 font-medium' : 'text-slate-500')}>
                      {formatDate(row.due_date)}
                    </td>
                    <td className="px-3 py-2.5 text-right text-slate-600">{row.planned_md}</td>
                    <td className="px-3 py-2.5 text-right text-slate-600">{row.actual_md}</td>
                    <td className={cn('px-3 py-2.5 text-right font-medium', variance >= 0 ? 'text-green-600' : 'text-red-500')}>
                      {variance >= 0 ? '+' : ''}{variance.toFixed(1)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {!loading && total > 0 && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
          <span className="text-xs text-slate-500">
            Showing {((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, total)} of {total}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage(1)}
              disabled={page === 1}
              className="px-2 py-1 text-xs rounded border border-slate-200 disabled:opacity-40 hover:bg-slate-50 transition-colors"
            >
              «
            </button>
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-2 py-1 text-xs rounded border border-slate-200 disabled:opacity-40 hover:bg-slate-50 transition-colors"
            >
              ‹
            </button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let p = page - 2 + i;
              if (page <= 3) p = i + 1;
              else if (page >= totalPages - 2) p = totalPages - 4 + i;
              if (p < 1 || p > totalPages) return null;
              return (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={cn(
                    'px-2.5 py-1 text-xs rounded border transition-colors',
                    p === page
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'border-slate-200 hover:bg-slate-50'
                  )}
                >
                  {p}
                </button>
              );
            })}
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-2 py-1 text-xs rounded border border-slate-200 disabled:opacity-40 hover:bg-slate-50 transition-colors"
            >
              ›
            </button>
            <button
              onClick={() => setPage(totalPages)}
              disabled={page === totalPages}
              className="px-2 py-1 text-xs rounded border border-slate-200 disabled:opacity-40 hover:bg-slate-50 transition-colors"
            >
              »
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
