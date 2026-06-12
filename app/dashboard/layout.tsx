import { redirect } from 'next/navigation';
import { getSessionFromCookies } from '@/lib/auth';

export default async function DashboardRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSessionFromCookies();
  if (!session) {
    redirect('/login');
  }
  return <>{children}</>;
}
