'use client';

import { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, XCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { ImportHistory as ImportHistoryType } from '@/types';
import { formatDate, cn } from '@/lib/utils';

interface Props {
  dashboardId: number;
  refreshKey?: number;
}

export function ImportHistory({ dashboardId, refreshKey }: Props) {
  const [data, setData] = useState<ImportHistoryType[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<number | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/import/history?dashboardId=${dashboardId}`);
      const json = await res.json();
      if (json.success) setData(json.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [dashboardId, refreshKey]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const StatusBadge = ({ status }: { status: string }) => {
    const configs: Record<string, { icon: any; label: string; class: string }> = {
      success: { icon: CheckCircle2, label: 'Success', class: 'bg-green-100 text-green-700 border-green-200' },
      partial: { icon: AlertCircle, label: 'Partial', class: 'bg-amber-100 text-amber-700 border-amber-200' },
      failed: { icon: XCircle, label: 'Failed', class: 'bg-red-100 text-red-700 border-red-200' },
    };
    const config = configs[status] || configs.failed;
    const Icon = config.icon;
    return (
      <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-medium', config.class)}>
        <Icon className="w-3 h-3" />
        {config.label}
      </span>
    );
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="flex items-center justify-between p-4 border-b border-slate-100">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">Import History</h3>
          <p className="text-xs text-slate-400 mt-0.5">Recent Excel imports</p>
        </div>
        <span className="text-xs bg-slate-100 text-slate-600 rounded-full px-2 py-1">{data.length} records</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100">
              <th className="px-4 py-2.5 text-left font-semibold text-slate-600">File</th>
              <th className="px-4 py-2.5 text-left font-semibold text-slate-600">Date</th>
              <th className="px-4 py-2.5 text-left font-semibold text-slate-600">By</th>
              <th className="px-4 py-2.5 text-right font-semibold text-slate-600">Total</th>
              <th className="px-4 py-2.5 text-right font-semibold text-slate-600">Inserted</th>
              <th className="px-4 py-2.5 text-right font-semibold text-slate-600">Updated</th>
              <th className="px-4 py-2.5 text-right font-semibold text-slate-600">Errors</th>
              <th className="px-4 py-2.5 text-center font-semibold text-slate-600">Status</th>
              <th className="px-4 py-2.5 w-8"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                    Loading...
                  </div>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                  No import history yet
                </td>
              </tr>
            ) : (
              data.map(row => {
                const errors = (() => {
                  try { return JSON.parse(row.errors_json || '[]'); } catch { return []; }
                })();
                const isExpanded = expanded === row.id;

                return (
                  <>
                    <tr
                      key={row.id}
                      className="border-b border-slate-50 hover:bg-slate-50 transition-colors"
                    >
                      <td className="px-4 py-2.5 font-medium text-slate-800 max-w-[200px] truncate" title={row.filename}>
                        📄 {row.filename}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                        {new Date(row.created_at).toLocaleDateString('id-ID', {
                          day: '2-digit', month: 'short', year: 'numeric',
                          hour: '2-digit', minute: '2-digit'
                        })}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{row.importer_name || '-'}</td>
                      <td className="px-4 py-2.5 text-right text-slate-700 font-medium">{row.total_rows}</td>
                      <td className="px-4 py-2.5 text-right text-green-600 font-medium">{row.inserted_rows}</td>
                      <td className="px-4 py-2.5 text-right text-blue-600 font-medium">{row.updated_rows}</td>
                      <td className="px-4 py-2.5 text-right">
                        <span className={row.error_rows > 0 ? 'text-red-600 font-medium' : 'text-slate-400'}>
                          {row.error_rows}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="px-4 py-2.5">
                        {errors.length > 0 && (
                          <button
                            onClick={() => setExpanded(isExpanded ? null : row.id)}
                            className="text-slate-400 hover:text-slate-600 p-0.5 rounded"
                          >
                            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </td>
                    </tr>
                    {isExpanded && errors.length > 0 && (
                      <tr key={`${row.id}-errors`} className="bg-red-50">
                        <td colSpan={9} className="px-4 py-3">
                          <div className="text-xs font-medium text-red-700 mb-2">Import Errors:</div>
                          <ul className="space-y-1">
                            {errors.map((err: string, i: number) => (
                              <li key={i} className="text-xs text-red-600 flex items-start gap-1.5">
                                <span className="text-red-400 mt-0.5 flex-shrink-0">•</span>
                                {err}
                              </li>
                            ))}
                          </ul>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
