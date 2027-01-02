import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { DashboardView } from '@/components/dashboard/dashboard-view';

export const metadata: Metadata = { title: 'More tools | Abudhabi Malayalees', robots: { index: false } };

export default async function MoreToolsPage() {
  if (!(await auth.api.getSession({ headers: await headers() }))) redirect('/login?redirect=/dashboard/more');
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <DashboardView />
      </main>
      <SiteFooter />
    </>
  );
}
