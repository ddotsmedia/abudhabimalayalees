import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { DirectoryBrowser } from '@/components/directory/directory-browser';
import { DirectoryHeading } from '@/components/directory/directory-heading';

export const metadata: Metadata = {
  title: 'Members Directory | Abu Dhabi Malayalees',
  description: 'Browse Malayalee professionals and community members across Abu Dhabi.',
};

export default function DirectoryPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col bg-background outline-none">
        <div className="border-b border-border bg-card px-4 py-10 text-center sm:px-6">
          <DirectoryHeading />
        </div>
        <Suspense fallback={null}>
          <DirectoryBrowser />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
