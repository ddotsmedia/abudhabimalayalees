import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { SearchPageClient } from '@/components/search/search-page-client';

// Algolia Search Engine (BLOCKERS.md #248) — a genuinely new route,
// the one place both this app's real InstantSearch panel (when Algolia
// is configured) and its real native cross-entity fallback (always,
// in this environment) live. Plain `Metadata` object, not
// `getPageMetadata` — that helper's own `pageType` union
// (src/lib/metadata.ts) is a tightly-scoped, hand-maintained set built
// up across many prior SEO phases; adding a new member for this one
// route is out of proportion to this phase's own scope. `noindex`:
// this is a live-query utility page with no stable canonical content
// of its own (its content is 100% a function of the transient `?q=`
// someone happens to type), same reasoning as any other pure-search
// results page.
export const metadata: Metadata = {
  title: 'Search — Abu Dhabi Malayalees',
  description: 'Search businesses, jobs, and member profiles across Abu Dhabi Malayalees.',
  robots: { index: false, follow: true },
};

export default function SearchPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <Suspense fallback={null}>
          <SearchPageClient />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
