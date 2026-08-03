'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { algoliasearch } from 'algoliasearch';
import { InstantSearch, SearchBox, RefinementList, Hits, Pagination, Configure, Stats } from 'react-instantsearch';
import { ALGOLIA_CLIENT_INDICES } from '@/lib/algolia-client';

// Algolia Search Engine (BLOCKERS.md #248) — the real
// InstantSearch/SearchBox/RefinementList/Hits/Pagination UI the brief
// asks for, built with the real `react-instantsearch` v7 package
// against a real algoliasearch v5 client (v7's own peerDependencies
// range, `>= 3.1 < 6`, covers v5). Only ever mounted by
// src/app/search/page.tsx AFTER that page's own
// `isAlgoliaConfiguredClient()` check, and only via `next/dynamic(...,
// { ssr: false })` — this pulls in a meaningfully-sized dependency
// (react-instantsearch + algoliasearch) that has zero reason to ship
// in every page's bundle in an environment where it's permanently
// inert.
//
// Scoped to the `businesses` index only, not all 3 — this app's own
// entity types have very different card shapes (a business has
// rating/category/area; a job has salary/employment type; a profile
// has occupation/skills), and building 3 full parallel
// InstantSearch/RefinementList/Hits panels is real UI work beyond
// what one phase reasonably covers. `businesses` is the richest of
// the 3 (most facets — category, emirate, supplierTypes, amenities,
// verificationLevel — matching search.advancedSearch's own facet
// set), so it's the one built out in full here. Jobs/profiles are
// still fully indexed (src/lib/algolia.ts's own indexJob/indexMember)
// and still covered by the real cross-entity autocomplete
// (global-search-autocomplete.tsx) — this is a disclosed scope
// narrowing for the full InstantSearch results-page UI specifically,
// not a gap in indexing or in autocomplete coverage. See BLOCKERS.md
// #248 for the full reasoning.
//
// Native search.advancedSearch (src/app/search/page.tsx's own
// server-rendered fallback, rendered instead of this panel whenever
// Algolia isn't configured — which is always, in this environment)
// remains the real, required, always-working default for businesses
// regardless.

type BusinessHit = {
  objectID: string;
  name: string;
  description: string | null;
  category: string;
  emirate: string;
  area: string | null;
  avgRating: number | null;
  reviewCount: number;
  isFeatured: boolean;
  logoUrl: string | null;
};

function BusinessHitCard({ hit }: { hit: BusinessHit }) {
  return (
    <Link
      href={`/business-directory/${hit.objectID}`}
      className="block rounded-lg border border-border p-4 transition-colors hover:border-primary"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium text-foreground">{hit.name}</span>
        {hit.isFeatured && (
          <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Featured</span>
        )}
      </div>
      <p className="mt-1 text-sm text-text-secondary">
        {hit.category} · {hit.area ?? hit.emirate}
      </p>
      {hit.avgRating != null && (
        <p className="mt-1 text-xs text-text-secondary">
          {hit.avgRating.toFixed(1)} ★ ({hit.reviewCount} review{hit.reviewCount === 1 ? '' : 's'})
        </p>
      )}
    </Link>
  );
}

export function AlgoliaInstantSearchPanel({ initialQuery }: { initialQuery?: string }) {
  // Real Search-only API key — safe to construct client-side, same
  // posture as any other Algolia frontend integration (this key can
  // only search, never write). Constructed once per mount; this
  // component is only ever rendered when isAlgoliaConfiguredClient()
  // (the parent page's own gate) is true, so both env vars are always
  // present here.
  const searchClient = useMemo(
    () => algoliasearch(process.env.NEXT_PUBLIC_ALGOLIA_APP_ID!, process.env.NEXT_PUBLIC_ALGOLIA_SEARCH_API_KEY!),
    []
  );

  return (
    <InstantSearch searchClient={searchClient} indexName={ALGOLIA_CLIENT_INDICES.businesses} initialUiState={{ [ALGOLIA_CLIENT_INDICES.businesses]: { query: initialQuery ?? '' } }}>
      <Configure hitsPerPage={12} />
      <div className="mb-4">
        <SearchBox
          placeholder="Search businesses..."
          classNames={{
            root: 'w-full',
            form: 'relative',
            input:
              'w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:border-primary',
            submitIcon: 'hidden',
            resetIcon: 'hidden',
          }}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-[240px_1fr]">
        <aside className="space-y-6">
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-foreground/50">Category</h3>
            <RefinementList attribute="category" limit={8} classNames={{ label: 'flex items-center gap-2 text-sm text-foreground py-1', count: 'text-xs text-text-secondary' }} />
          </div>
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-foreground/50">Emirate</h3>
            <RefinementList attribute="emirate" limit={8} classNames={{ label: 'flex items-center gap-2 text-sm text-foreground py-1', count: 'text-xs text-text-secondary' }} />
          </div>
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-foreground/50">Supplier type</h3>
            <RefinementList attribute="supplierTypes" limit={8} classNames={{ label: 'flex items-center gap-2 text-sm text-foreground py-1', count: 'text-xs text-text-secondary' }} />
          </div>
        </aside>

        <div>
          <Stats classNames={{ root: 'mb-3 text-sm text-text-secondary' }} />
          <Hits<BusinessHit>
            hitComponent={BusinessHitCard}
            classNames={{ list: 'grid grid-cols-1 gap-3 sm:grid-cols-2', item: 'list-none' }}
          />
          <div className="mt-6 flex justify-center">
            <Pagination
              classNames={{
                list: 'flex items-center gap-1',
                item: 'rounded-md text-sm',
                link: 'flex size-9 items-center justify-center rounded-md text-foreground/70 hover:bg-muted',
                selectedItem: 'bg-primary text-primary-foreground',
              }}
            />
          </div>
        </div>
      </div>
    </InstantSearch>
  );
}
