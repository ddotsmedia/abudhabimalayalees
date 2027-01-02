import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { ClassifiedsBrowser } from '@/components/classifieds/classifieds-browser';
import { TrendingClassifieds } from '@/components/classifieds/trending-classifieds';
import { SavedSearchesSidebar } from '@/components/classifieds/saved-searches-sidebar';
import { Skeleton } from '@/components/ui/skeleton';
import { getPageMetadata } from '@/lib/metadata';
import { getServerCaller } from '@/lib/trpc/server';

// SEO Phase 1.1 task 2 — routed through the same centralized
// getPageMetadata every other page in this pass uses, rather than the
// plain literal this file had before (real content, same "static-but-
// real generateMetadata per section, not per-item" ask as /jobs
// below). See BLOCKERS.md for the title-format note this creates.
//
// SEO Phase 1.3 task 4 — converted from the static `export const
// metadata` above to this `generateMetadata({ searchParams })` form.
// The canonical getPageMetadata({ pageType: 'classifiedsList' })
// already returns is a fixed literal ('/classifieds') that doesn't
// actually vary with any query string — a static export would have
// produced the identical, already-correct output for `?page=2` too.
// This conversion is done anyway per the task's own explicit
// instruction (its literal ask: prove the `/classifieds?page=2` →
// canonical `/classifieds` case is handled at the request level, not
// just "happens to be correct because the value never changes"). The
// awaited `searchParams` below is deliberately not threaded into the
// canonical computation — see the comment there.
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  // Consumed only to make explicit that every real filter/sort/
  // pagination param this list's own ClassifiedsBrowser reads (page, q,
  // category, area, condition, priceMin, priceMax, rating, verified,
  // view — see classifieds-browser.tsx's own useSearchParams calls) is
  // stripped from the canonical, not just the one (`page`) the brief
  // named — none of them designates a distinct indexable resource.
  // getPageMetadata's own 'classifiedsList' branch already hardcodes
  // the clean base path regardless of what's read here.
  void (await searchParams);
  return getPageMetadata({ pageType: 'classifiedsList' });
}

export default async function ClassifiedsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  // ClassifiedsBrowser reads its filter state from useSearchParams() only
  // once, at mount — remounting it via this key whenever the query
  // string changes (e.g. a "Load" click from SavedSearchesSidebar
  // navigating to a new /classifieds?... URL) is what makes that
  // navigation actually re-apply the new filters instead of the
  // component silently keeping its stale first-mount state. See
  // BLOCKERS.md.
  const pairs: string[][] = Object.entries(sp).flatMap(([k, v]) =>
    v == null ? [] : Array.isArray(v) ? v.map((vv) => [k, vv]) : [[k, v]]
  );
  const browserKey = new URLSearchParams(pairs).toString();

  const initial = browserKey ? undefined : await (await getServerCaller()).classifieds.list({ page: 1 });

  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-background">
        <div className="border-b border-border bg-card px-4 py-10 text-center sm:px-6">
          <h1 className="font-heading text-3xl font-semibold text-foreground sm:text-4xl">
            Classifieds
          </h1>
          <p className="mt-2 text-text-secondary">
            Buy, sell, and find services within the Abu Dhabi Malayalee community.
          </p>
        </div>
        <TrendingClassifieds />
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:grid lg:grid-cols-[1fr_280px] lg:items-start lg:gap-8">
          <Suspense
            fallback={
              <div className="py-12">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <Skeleton key={i} className="h-56 rounded-lg" />
                  ))}
                </div>
              </div>
            }
          >
            <ClassifiedsBrowser key={browserKey} initial={initial} />
          </Suspense>
          <aside className="pb-12 lg:sticky lg:top-20 lg:pt-12">
            <SavedSearchesSidebar />
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
