'use client';

import { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  LayoutDashboard, Plus, Archive, ChevronRight, Settings,
  LogOut, BarChart3, Users, Loader2, Copy, ArchiveRestore
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dashboard } from '@/types';
import { useAuthStore } from '@/components/providers/FilterContext';
import { useToast } from '@/hooks/use-toast';
import { AddDashboardModal } from '@/components/modals/AddDashboardModal';

interface SidebarProps {
  dashboards: Dashboard[];
  currentId: number;
  onRefresh: () => void;
}

export function Sidebar({ dashboards, currentId, onRefresh }: SidebarProps) {
  const router = useRouter();
  const { username, role, clearAuth } = useAuthStore();
  const { toast } = useToast();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [cloning, setCloning] = useState<number | null>(null);
  const [archiving, setArchiving] = useState<number | null>(null);

  const activeDashboards = dashboards.filter(d => !d.is_archived);
  const archivedDashboards = dashboards.filter(d => d.is_archived);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    clearAuth();
    router.push('/login');
  };

  const handleClone = async (e: React.MouseEvent, id: number, name: string) => {
    e.stopPropagation();
    setCloning(id);
    try {
      const res = await fetch(`/api/dashboards/${id}/clone`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        toast({ title: 'Dashboard cloned', description: `"${name} (Copy)" created`, variant: 'success' as any });
        onRefresh();
        router.push(`/dashboard/${data.data.id}`);
      } else {
        toast({ title: 'Clone failed', description: data.error, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to clone dashboard', variant: 'destructive' });
    } finally {
      setCloning(null);
    }
  };

  const handleArchive = async (e: React.MouseEvent, id: number, isArchived: boolean) => {
    e.stopPropagation();
    setArchiving(id);
    try {
      const res = await fetch(`/api/dashboards/${id}/archive`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        toast({ title: isArchived ? 'Dashboard unarchived' : 'Dashboard archived', variant: 'success' as any });
        onRefresh();
        if (!isArchived && id === currentId) {
          const remaining = activeDashboards.filter(d => d.id !== id);
          if (remaining.length > 0) router.push(`/dashboard/${remaining[0].id}`);
          else router.push('/dashboard');
        }
      } else {
        toast({ title: 'Error', description: data.error, variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to archive dashboard', variant: 'destructive' });
    } finally {
      setArchiving(null);
    }
  };

  return (
    <>
      <aside className="fixed left-0 top-0 h-screen w-64 bg-slate-900 text-white flex flex-col z-40">
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-700/50">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center flex-shrink-0">
            <BarChart3 className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-sm leading-tight">Dashboard</h1>
            <p className="text-xs text-slate-400 leading-tight">Management System</p>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto py-4 px-3">
          {/* Active Dashboards */}
          <div className="mb-2">
            <div className="flex items-center justify-between px-2 mb-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Dashboards</span>
              {role === 'admin' && (
                <button
                  onClick={() => setShowAddModal(true)}
                  className="w-5 h-5 rounded flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
                  title="Add Dashboard"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="space-y-0.5">
              {activeDashboards.map(dashboard => (
                <DashboardItem
                  key={dashboard.id}
                  dashboard={dashboard}
                  isActive={dashboard.id === currentId}
                  isCloning={cloning === dashboard.id}
                  isArchiving={archiving === dashboard.id}
                  role={role}
                  onClick={() => router.push(`/dashboard/${dashboard.id}`)}
                  onClone={(e) => handleClone(e, dashboard.id, dashboard.name)}
                  onArchive={(e) => handleArchive(e, dashboard.id, false)}
                />
              ))}

              {activeDashboards.length === 0 && (
                <div className="px-3 py-4 text-center">
                  <p className="text-xs text-slate-500">No dashboards yet</p>
                  {role === 'admin' && (
                    <button
                      onClick={() => setShowAddModal(true)}
                      className="mt-2 text-xs text-blue-400 hover:text-blue-300"
                    >
                      + Create one
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Archived Dashboards */}
          {archivedDashboards.length > 0 && (
            <div className="mt-4">
              <button
                onClick={() => setShowArchived(!showArchived)}
                className="flex items-center justify-between w-full px-2 mb-2 group"
              >
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Archive className="w-3 h-3" />
                  Archived ({archivedDashboards.length})
                </span>
                <ChevronRight className={cn('w-3 h-3 text-slate-500 transition-transform', showArchived && 'rotate-90')} />
              </button>

              {showArchived && (
                <div className="space-y-0.5">
                  {archivedDashboards.map(dashboard => (
                    <DashboardItem
                      key={dashboard.id}
                      dashboard={dashboard}
                      isActive={dashboard.id === currentId}
                      isCloning={cloning === dashboard.id}
                      isArchiving={archiving === dashboard.id}
                      role={role}
                      isArchived
                      onClick={() => router.push(`/dashboard/${dashboard.id}`)}
                      onClone={(e) => handleClone(e, dashboard.id, dashboard.name)}
                      onArchive={(e) => handleArchive(e, dashboard.id, true)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* User info & logout */}
        <div className="border-t border-slate-700/50 p-3">
          <div className="flex items-center gap-3 px-2 py-2 rounded-lg">
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-bold text-white uppercase">{username?.[0] || 'U'}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{username}</p>
              <p className="text-xs text-slate-400 capitalize">{role}</p>
            </div>
            <button
              onClick={handleLogout}
              className="text-slate-400 hover:text-red-400 transition-colors p-1 rounded"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      <AddDashboardModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onCreated={(dashboard) => {
          onRefresh();
          router.push(`/dashboard/${dashboard.id}`);
        }}
      />
    </>
  );
}

interface DashboardItemProps {
  dashboard: Dashboard;
  isActive: boolean;
  isCloning: boolean;
  isArchiving: boolean;
  role: string | null;
  isArchived?: boolean;
  onClick: () => void;
  onClone: (e: React.MouseEvent) => void;
  onArchive: (e: React.MouseEvent) => void;
}

function DashboardItem({ dashboard, isActive, isCloning, isArchiving, role, isArchived, onClick, onClone, onArchive }: DashboardItemProps) {
  return (
    <div
      className={cn(
        'group flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-all',
        isActive ? 'bg-slate-700 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200',
        isArchived && 'opacity-70'
      )}
      onClick={onClick}
    >
      <div
        className="w-2 h-2 rounded-full flex-shrink-0"
        style={{ backgroundColor: isArchived ? '#64748b' : (dashboard.color || '#3b82f6') }}
      />
      <span className="flex-1 text-sm truncate font-medium">{dashboard.name}</span>

      {role === 'admin' && (
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          {!isArchived && (
            <button
              onClick={onClone}
              className="p-1 rounded hover:bg-slate-600 text-slate-400 hover:text-white transition-colors"
              title="Clone"
              disabled={isCloning}
            >
              {isCloning ? <Loader2 className="w-3 h-3 animate-spin" /> : <Copy className="w-3 h-3" />}
            </button>
          )}
          <button
            onClick={onArchive}
            className="p-1 rounded hover:bg-slate-600 text-slate-400 hover:text-amber-400 transition-colors"
            title={isArchived ? 'Unarchive' : 'Archive'}
            disabled={isArchiving}
          >
            {isArchiving ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : isArchived ? (
              <ArchiveRestore className="w-3 h-3" />
            ) : (
              <Archive className="w-3 h-3" />
            )}
          </button>
        </div>
      )}
    </div>
  );
}
