import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { FeedView } from '@/components/dashboard/feed-view';

export const metadata: Metadata = { title: 'Your Feed | Abu Dhabi Malayalees' };

export default function FeedPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <FeedView />
      </main>
      <SiteFooter />
    </>
  );
}
