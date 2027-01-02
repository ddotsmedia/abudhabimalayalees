import { pageMetadata } from '@/lib/page-metadata';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getServerCaller } from '@/lib/trpc/server';
import { NewsBrowser } from '@/components/news/news-browser';

export const metadata = pageMetadata({
  title: 'Malayalee News in Abu Dhabi',
  description: 'Announcements, event reports and news for the Malayalee community in Abu Dhabi.',
  path: '/news',
});

export default async function NewsPage() {
  const initial = await (await getServerCaller()).news.list({ page: 1 });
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
        <NewsBrowser initial={initial} />
      </main>
      <SiteFooter />
    </>
  );
}
