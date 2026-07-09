import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { GalleryBrowser } from '@/components/gallery/gallery-browser';

export const metadata: Metadata = {
  title: 'Community Gallery | Abu Dhabi Malayalees',
  description: 'Photos from Abu Dhabi Malayalees community events and celebrations.',
};

export default function GalleryPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="border-b border-border bg-card px-4 py-10 text-center sm:px-6">
          <h1 className="font-heading text-3xl font-semibold text-foreground sm:text-4xl">
            Community Gallery
          </h1>
          <p className="mt-2 text-text-secondary">
            Photos from Abu Dhabi Malayalees community events and celebrations.
          </p>
        </div>
        <GalleryBrowser />
      </main>
      <SiteFooter />
    </>
  );
}
