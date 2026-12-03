import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { AdvancedSearchBrowser } from '@/components/business-directory/advanced-search-browser';

export const metadata: Metadata = {
  title: 'Advanced Search | Business Directory | Abu Dhabi Malayalees',
  description: 'Search Malayalee-owned businesses by category, emirate, and supplier type.',
  // Audit F12 — arbitrary filter combinations: noindex, self-canonical.
  robots: { index: false, follow: true },
  alternates: { canonical: '/business-directory/search' },
};

export default function BusinessDirectorySearchPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="border-b border-border bg-card px-4 py-10 text-center sm:px-6">
          <h1 className="font-heading text-3xl font-semibold text-foreground sm:text-4xl">
            Advanced Search
          </h1>
          <p className="mt-2 text-text-secondary">
            Combine category, emirate, and supplier type to find exactly what you need.
          </p>
        </div>
        <Suspense fallback={null}>
          <AdvancedSearchBrowser />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
