import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { SlidersHorizontal } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { BusinessDirectoryBrowser } from '@/components/business-directory/business-directory-browser';
import { CategoryTreeBrowser } from '@/components/business-directory/category-tree-browser';
import { FeaturedSuppliersCarousel } from '@/components/business-directory/featured-suppliers-carousel';
import { getPageMetadata } from '@/lib/metadata';
import { getUiVersion } from '@/lib/ui-version';
import { V2Directory } from '@/components/v2/v2-directory';

// SEO Phase 1.3 — this file had NO metadata export at all before this
// (a real gap this phase's own required canonical work surfaced — see
// BLOCKERS.md), routed through the same centralized getPageMetadata
// every other list page in this app uses.
export const metadata: Metadata = getPageMetadata({ pageType: 'businessList' });

export default async function BusinessDirectoryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if ((await getUiVersion()) === 'v2') {
    return (
      <>
        <SiteHeader />
        <V2Directory searchParams={await searchParams} />
        <SiteFooter />
      </>
    );
  }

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
          {/* Business Directory Phase 10.3 -- entry point into the new
              dedicated advanced-search page (category + emirate +
              supplier type combined, with facets/sorting/saved
              searches this page's own filter row doesn't have). */}
          <Link
            href="/business-directory/search"
            className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:border-gold hover:text-gold"
          >
            <SlidersHorizontal className="size-3.5" />
            Advanced search
          </Link>
        </div>
        {/* Business Directory Phase 12.1 task 3 -- "Featured Suppliers"
            top carousel, placed above the category tree so it's the
            very first content a visitor sees on this page. */}
        <FeaturedSuppliersCarousel />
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
