import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { MyQuoteRequestsView } from '@/components/dashboard/my-quote-requests-view';

export const metadata: Metadata = { title: 'My Quote Requests | Abu Dhabi Malayalees' };

export default function MyQuoteRequestsPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <MyQuoteRequestsView />
      </main>
      <SiteFooter />
    </>
  );
}
