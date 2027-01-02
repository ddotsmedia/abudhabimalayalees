import { pageMetadata } from '@/lib/page-metadata';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getServerCaller } from '@/lib/trpc/server';
import { GalleryBrowser } from '@/components/gallery/gallery-browser';

export const metadata = pageMetadata({
  title: 'Community Gallery',
  description: 'Photos from Malayalee community events and celebrations in Abu Dhabi: Onam, cultural programmes and get-togethers of Abudhabi Malayalees.',
  path: '/gallery',
});

export default async function GalleryPage() {
  const initial = await (await getServerCaller()).gallery.list({ page: 1 });
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="border-b border-border bg-card px-4 py-10 text-center sm:px-6">
          <h1 className="font-heading text-3xl font-semibold text-foreground sm:text-4xl">
            Community Gallery
          </h1>
          <p className="mt-2 text-text-secondary">
            Photos from Abudhabi Malayalees community events and celebrations.
          </p>
        </div>
        <GalleryBrowser initial={initial} />
      </main>
      <SiteFooter />
    </>
  );
}
