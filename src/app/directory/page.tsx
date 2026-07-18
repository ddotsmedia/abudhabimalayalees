import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { DirectoryBrowser } from '@/components/directory/directory-browser';

export const metadata: Metadata = {
  title: 'Members Directory | Abu Dhabi Malayalees',
  description: 'Browse Malayalee professionals and community members across Abu Dhabi.',
};

export default function DirectoryPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="border-b border-border bg-card px-4 py-10 text-center sm:px-6">
          <h1 className="font-heading text-3xl font-semibold text-foreground sm:text-4xl">
            Members Directory
          </h1>
          <p className="mt-2 text-text-secondary">
            Connect with Malayalee professionals across Abu Dhabi.
          </p>
        </div>
        <Suspense fallback={null}>
          <DirectoryBrowser />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
