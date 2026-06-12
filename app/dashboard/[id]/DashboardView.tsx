'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Toaster } from '@/components/ui/toaster';
import { Sidebar } from '@/components/layout/Sidebar';
import { Header } from '@/components/layout/Header';
import { GlobalFilterPanel } from '@/components/dashboard/GlobalFilterPanel';
import { KPICards } from '@/components/dashboard/KPICards';
import { InitiativeByStatus } from '@/components/dashboard/InitiativeByStatus';
import { InitiativeByPlatform } from '@/components/dashboard/InitiativeByPlatform';
import { ResourceUtilization } from '@/components/dashboard/ResourceUtilization';
import { DeliveryTimeline } from '@/components/dashboard/DeliveryTimeline';
import { RequirementTable } from '@/components/dashboard/RequirementTable';
import { ImportHistory } from '@/components/dashboard/ImportHistory';
import { useAuthStore, useFilterStore } from '@/components/providers/FilterContext';
import { Dashboard } from '@/types';
import { AuthPayload } from '@/types';

interface Props {
  dashboardId: number;
  session: AuthPayload;
}

export function DashboardView({ dashboardId, session }: Props) {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const { setFilter } = useFilterStore();
  const [dashboards, setDashboards] = useState<Dashboard[]>([]);
  const [currentDashboard, setCurrentDashboard] = useState<Dashboard | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);

  // Initialize auth store
  useEffect(() => {
    setAuth(session.userId, session.username, session.role);
  }, [session, setAuth]);

  const fetchDashboards = useCallback(async () => {
    try {
      const [activeRes, archivedRes] = await Promise.all([
        fetch('/api/dashboards'),
        fetch('/api/dashboards?archived=true'),
      ]);
      const [activeData, archivedData] = await Promise.all([
        activeRes.json(),
        archivedRes.json(),
      ]);
      const all = [...(activeData.data || []), ...(archivedData.data || [])];
      setDashboards(all);

      const current = all.find(d => d.id === dashboardId);
      if (current) {
        setCurrentDashboard(current);
      } else if (all.length > 0) {
        router.push(`/dashboard/${all[0].id}`);
      }
    } catch (e) {
      console.error('Failed to fetch dashboards:', e);
    } finally {
      setLoading(false);
    }
  }, [dashboardId, router]);

  useEffect(() => {
    fetchDashboards();
  }, [fetchDashboards]);

  const handleRefresh = () => {
    setRefreshKey(k => k + 1);
    fetchDashboards();
  };

  const handleStatusClick = (status: string) => {
    setFilter('status', status);
  };

  const handlePlatformClick = (platform: string) => {
    setFilter('platform', platform);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!currentDashboard) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-slate-500">Dashboard not found</p>
          <button
            onClick={() => router.push('/dashboard')}
            className="mt-3 text-blue-600 hover:underline text-sm"
          >
            Go to dashboards
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar
        dashboards={dashboards}
        currentId={dashboardId}
        onRefresh={fetchDashboards}
      />

      {/* Main content */}
      <div className="ml-64 min-h-screen flex flex-col">
        <Header
          dashboard={currentDashboard}
          onImportSuccess={handleRefresh}
        />

        <main className="flex-1 p-6 space-y-5">
          {/* Global Filters */}
          <GlobalFilterPanel dashboardId={dashboardId} />

          {/* KPI Cards */}
          <KPICards dashboardId={dashboardId} refreshKey={refreshKey} />

          {/* Charts Row 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
            <div className="lg:col-span-2">
              <InitiativeByStatus
                dashboardId={dashboardId}
                refreshKey={refreshKey}
                onStatusClick={handleStatusClick}
              />
            </div>
            <div className="lg:col-span-3">
              <InitiativeByPlatform
                dashboardId={dashboardId}
                refreshKey={refreshKey}
                onPlatformClick={handlePlatformClick}
              />
            </div>
          </div>

          {/* Charts Row 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <ResourceUtilization dashboardId={dashboardId} refreshKey={refreshKey} />
            <DeliveryTimeline dashboardId={dashboardId} refreshKey={refreshKey} />
          </div>

          {/* Requirement Table */}
          <RequirementTable dashboardId={dashboardId} refreshKey={refreshKey} />

          {/* Import History */}
          <ImportHistory dashboardId={dashboardId} refreshKey={refreshKey} />
        </main>
      </div>

      <Toaster />
    </div>
  );
}
