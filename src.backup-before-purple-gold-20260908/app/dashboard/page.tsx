import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { DashboardView } from '@/components/dashboard/dashboard-view';

export const metadata: Metadata = { title: 'My Dashboard | Abu Dhabi Malayalees' };

export default function DashboardPage() {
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
