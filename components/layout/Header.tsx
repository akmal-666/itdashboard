'use client';

import { useState } from 'react';
import { Upload, RefreshCw, Bell } from 'lucide-react';
import { Dashboard } from '@/types';
import { useAuthStore } from '@/components/providers/FilterContext';
import { ImportExcelModal } from '@/components/modals/ImportExcelModal';
import { Button } from '@/components/ui/button';

interface HeaderProps {
  dashboard: Dashboard;
  onImportSuccess: () => void;
}

export function Header({ dashboard, onImportSuccess }: HeaderProps) {
  const { role } = useAuthStore();
  const [showImport, setShowImport] = useState(false);

  return (
    <>
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-30 shadow-sm">
        <div className="flex items-center gap-3">
          <div
            className="w-3 h-8 rounded-full"
            style={{ backgroundColor: dashboard.color || '#3b82f6' }}
          />
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">{dashboard.name}</h1>
            {dashboard.description && (
              <p className="text-xs text-slate-500 leading-tight">{dashboard.description}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {dashboard.is_archived === 1 && (
            <span className="text-xs bg-amber-100 text-amber-700 border border-amber-200 px-2 py-1 rounded-full font-medium">
              Archived
            </span>
          )}

          {role === 'admin' && dashboard.is_archived !== 1 && (
            <Button
              onClick={() => setShowImport(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white gap-2 text-sm h-9"
            >
              <Upload className="w-4 h-4" />
              Import Excel
            </Button>
          )}
        </div>
      </header>

      {showImport && (
        <ImportExcelModal
          dashboardId={dashboard.id}
          open={showImport}
          onClose={() => setShowImport(false)}
          onSuccess={() => {
            setShowImport(false);
            onImportSuccess();
          }}
        />
      )}
    </>
  );
}
