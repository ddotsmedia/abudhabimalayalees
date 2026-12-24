import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import { auth } from '@/lib/auth';
import { AdminSidebar, AdminTopbar } from '@/components/admin/admin-sidebar';
import { AdminCommandPalette } from '@/components/admin/command-palette';
import { v2FontVars } from '@/components/v2/fonts';
import { AdminLiveSync } from '@/components/admin/admin-live-sync';

// SEO Phase 1.1 task 2 — ONE shared metadata entry covering all 15
// admin subpages via this layout, not 15 individual `generateMetadata`
// exports. These are internal dashboard pages, not content meant to
// rank (and every subpage is already auth-gated by this same layout
// below), so `robots: { index: false, follow: false }` is the whole
// point here — each subpage's own existing `export const metadata`
// (page-specific titles like "Manage Businesses | Abu Dhabi
// Malayalees") is left untouched and simply merges with this layout's
// `robots` field via Next's metadata inheritance, same as any other
// nested layout/page metadata pair in the App Router. See BLOCKERS.md.
export const metadata: Metadata = {
  title: 'Admin | Abudhabi Malayalees',
  robots: { index: false, follow: false },
};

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
    <div className={`${v2FontVars} admin-ui flex min-h-screen`}>
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col bg-background">
        <AdminTopbar name={session.user.name} email={session.user.email} />
        {!session.user.twoFactorEnabled && (
          <p className="border-b border-[#f2c14e] bg-[#fff8e1] px-4 py-2.5 text-sm text-[#4a3500]">
            Protect the members&apos; details: turn on two-step sign-in for this admin account.{' '}
            <Link href="/account/security" className="font-semibold underline">Turn it on</Link>
          </p>
        )}
        <main className="min-w-0 flex-1">{children}</main>
      </div>
      {/* Admin Panel Upgrade V2 — layered on top of the real auth gate
          above, not a replacement for it. Toaster/CommandPalette are
          both 'use client' components imported into this server
          layout, same pattern as every other client-in-server-tree
          component elsewhere in this app. */}
      <AdminCommandPalette />
      <Toaster position="top-right" richColors />
      <AdminLiveSync />
    </div>
  );
}
