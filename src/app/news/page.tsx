import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { NewsBrowser } from '@/components/news/news-browser';

export const metadata: Metadata = {
  title: 'News | Abu Dhabi Malayalees',
  description: 'Community announcements, event recaps, and partnership news.',
  alternates: { canonical: '/news' },
};

export default function NewsPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="border-b border-border bg-card px-4 py-10 text-center sm:px-6">
          <h1 className="font-heading text-3xl font-semibold text-foreground sm:text-4xl">News</h1>
          <p className="mt-2 text-text-secondary">
            Community announcements, event recaps, and partnership news.
          </p>
        </div>
        <NewsBrowser />
      </main>
      <SiteFooter />
    </>
  );
}
