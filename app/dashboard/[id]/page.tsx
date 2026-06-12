import { DashboardView } from './DashboardView';
import { getSessionFromCookies } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function DashboardPage({ params }: { params: { id: string } }) {
  const session = await getSessionFromCookies();
  if (!session) redirect('/login');

  return (
    <DashboardView
      dashboardId={Number(params.id)}
      session={session}
    />
  );
}
