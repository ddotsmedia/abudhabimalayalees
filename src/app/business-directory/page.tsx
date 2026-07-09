import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { BusinessDirectoryBrowser } from '@/components/business-directory/business-directory-browser';

export const metadata: Metadata = {
  title: 'Business Directory | Abu Dhabi Malayalees',
  description: 'Discover Malayalee-owned businesses and services across Abu Dhabi.',
};

export default function BusinessDirectoryPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="border-b border-border bg-card px-4 py-10 text-center sm:px-6">
          <h1 className="font-heading text-3xl font-semibold text-foreground sm:text-4xl">
            Business Directory
          </h1>
          <p className="mt-2 text-text-secondary">
            Discover Malayalee-owned businesses and services across Abu Dhabi.
          </p>
        </div>
        <Suspense fallback={null}>
          <BusinessDirectoryBrowser />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
