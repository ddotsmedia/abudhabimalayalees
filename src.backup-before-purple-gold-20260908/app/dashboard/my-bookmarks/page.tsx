import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { MyBookmarksView } from '@/components/dashboard/my-bookmarks-view';

export const metadata: Metadata = { title: 'My Bookmarks | Abu Dhabi Malayalees' };

export default function MyBookmarksPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <MyBookmarksView />
      </main>
      <SiteFooter />
    </>
  );
}
