import { redirect } from 'next/navigation';
import { getDb } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';

export default async function DashboardPage() {
  ensureSeeded();
  const db = getDb();
  const first = db.prepare('SELECT id FROM dashboards WHERE is_archived = 0 ORDER BY created_at ASC LIMIT 1').get() as { id: number } | undefined;
  if (first) {
    redirect(`/dashboard/${first.id}`);
  }
  redirect('/dashboard/new');
}
