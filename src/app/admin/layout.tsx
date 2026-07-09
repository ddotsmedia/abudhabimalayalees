import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { AdminSidebar } from '@/components/admin/admin-sidebar';

// The real signed-in-AND-role==='admin' check. Middleware only checks for a
// session cookie (see BLOCKERS.md #17 for why the role check can't live
// there) — this Server Component layout runs in a genuine Node.js request
// context where auth.api.getSession() reliably hits Postgres via Drizzle.
// This is UX only, not the security boundary — every admin mutation also
// enforces role==='admin' itself via adminProcedure (Phase 7 task 7).
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect('/login?redirect=%2Fadmin');
  }

  if (session.user.role !== 'admin') {
    redirect('/?error=forbidden');
  }

  return (
    <div className="flex min-h-screen flex-col sm:flex-row">
      <AdminSidebar />
      <main className="min-w-0 flex-1 bg-background">{children}</main>
    </div>
  );
}
