import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';

// The real signed-in-AND-role==='admin' check. Middleware only checks for a
// session cookie (see BLOCKERS.md #17 for why the role check can't live
// there) — this Server Component layout runs in a genuine Node.js request
// context where auth.api.getSession() reliably hits Postgres via Drizzle.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect('/login?redirect=%2Fadmin');
  }

  if (session.user.role !== 'admin') {
    redirect('/?error=forbidden');
  }

  return <>{children}</>;
}
