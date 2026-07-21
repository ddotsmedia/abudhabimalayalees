import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { BusinessDirectoryBrowser } from '@/components/business-directory/business-directory-browser';
import { CategoryTreeBrowser } from '@/components/business-directory/category-tree-browser';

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
        {/* Business Directory Phase 10.2 task 3 -- expandable product
            category tree, a directory-wide navigation entry point into
            task 4's own /categories/[slug] pages. Placed above the
            business filter/grid below -- a distinct "browse by product
            category" surface, not a filter on the business grid itself
            (this taxonomy categorizes products, not businesses; see
            product-categories.ts's own header comment on why it's a
            deliberately separate concept from businessCategoryEnum). */}
        <div className="mx-auto w-full max-w-6xl px-4 pt-8 sm:px-6">
          <CategoryTreeBrowser />
        </div>
        <Suspense fallback={null}>
          <BusinessDirectoryBrowser />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
