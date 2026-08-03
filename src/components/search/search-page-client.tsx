'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Search as SearchIcon, Loader2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { isAlgoliaConfiguredClient } from '@/lib/algolia-client';

// Algolia Search Engine (BLOCKERS.md #248) — code-split, client-only:
// `AlgoliaInstantSearchPanel` pulls in `react-instantsearch` +
// `algoliasearch`, both meaningfully sized and permanently unused in
// this environment (isAlgoliaConfiguredClient() is false everywhere
// right now) — `next/dynamic(..., { ssr: false })` keeps that weight
// out of this route's server-rendered HTML and out of the initial
// client bundle entirely, only fetched if/when Algolia is ever
// configured.
const AlgoliaInstantSearchPanel = dynamic(
  () => import('@/components/search/algolia-instant-search-panel').then((m) => m.AlgoliaInstantSearchPanel),
  { ssr: false, loading: () => <div className="py-16 text-center text-sm text-text-secondary">Loading search…</div> }
);

// Real, native, zero-dependency fallback — the required default
// everywhere in this environment. Reuses this app's own already-
// shipped search.advancedSearch/jobs.list/members.list procedures
// directly (no new query logic duplicated), same as
// global-search-autocomplete.tsx's own native path.
function NativeSearchResults({ query }: { query: string }) {
  const enabled = query.trim().length >= 2;
  const businessQuery = trpc.search.advancedSearch.useQuery({ searchQuery: query, page: 1 }, { enabled });
  const jobQuery = trpc.jobs.list.useQuery({ search: query, page: 1 }, { enabled });
  const memberQuery = trpc.members.list.useQuery({ search: query, page: 1 }, { enabled });

  if (!enabled) {
    return <p className="py-16 text-center text-sm text-text-secondary">Type at least 2 characters to search.</p>;
  }

  const loading = businessQuery.isFetching || jobQuery.isFetching || memberQuery.isFetching;

  return (
    <div className="space-y-10">
      {loading && (
        <div className="flex items-center justify-center gap-2 text-sm text-text-secondary">
          <Loader2 className="size-4 animate-spin" /> Searching…
        </div>
      )}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold text-foreground">Businesses</h2>
          {businessQuery.data && businessQuery.data.total > 0 && (
            <Link
              href={`/business-directory/search?q=${encodeURIComponent(query)}`}
              className="text-sm text-primary hover:underline"
            >
              View all {businessQuery.data.total} →
            </Link>
          )}
        </div>
        {businessQuery.data && businessQuery.data.items.length === 0 && (
          <p className="text-sm text-text-secondary">No businesses match &quot;{query}&quot;.</p>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {businessQuery.data?.items.slice(0, 6).map((b) => (
            <Link
              key={b.id}
              href={`/business-directory/${b.id}`}
              className="block rounded-lg border border-border p-4 transition-colors hover:border-primary"
            >
              <span className="font-medium text-foreground">{b.name}</span>
              <p className="mt-1 text-sm text-text-secondary">
                {b.category} · {b.area ?? b.emirate}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold text-foreground">Jobs</h2>
          {jobQuery.data && jobQuery.data.total > 0 && (
            <Link href={`/jobs?search=${encodeURIComponent(query)}`} className="text-sm text-primary hover:underline">
              View all {jobQuery.data.total} →
            </Link>
          )}
        </div>
        {jobQuery.data && jobQuery.data.items.length === 0 && (
          <p className="text-sm text-text-secondary">No jobs match &quot;{query}&quot;.</p>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {jobQuery.data?.items.slice(0, 6).map((j) => (
            <Link key={j.id} href={`/jobs/${j.id}`} className="block rounded-lg border border-border p-4 transition-colors hover:border-primary">
              <span className="font-medium text-foreground">{j.title}</span>
              <p className="mt-1 text-sm text-text-secondary">
                {j.company} · {j.area}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold text-foreground">Members</h2>
          {memberQuery.data && memberQuery.data.total > 0 && (
            <Link href={`/directory?search=${encodeURIComponent(query)}`} className="text-sm text-primary hover:underline">
              View all {memberQuery.data.total} →
            </Link>
          )}
        </div>
        {memberQuery.data && memberQuery.data.items.length === 0 && (
          <p className="text-sm text-text-secondary">No members match &quot;{query}&quot;.</p>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {memberQuery.data?.items.slice(0, 6).map((m) => (
            <Link
              key={m.id}
              href={`/directory/${m.id}`}
              className="block rounded-lg border border-border p-4 transition-colors hover:border-primary"
            >
              <span className="font-medium text-foreground">{m.name}</span>
              {m.occupation && <p className="mt-1 text-sm text-text-secondary">{m.occupation}</p>}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

export function SearchPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';
  const [rawQuery, setRawQuery] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery);
  const useAlgolia = isAlgoliaConfiguredClient();

  useEffect(() => {
    const id = setTimeout(() => {
      setQuery(rawQuery.trim());
      const params = new URLSearchParams();
      if (rawQuery.trim()) params.set('q', rawQuery.trim());
      router.replace(`/search${params.toString() ? `?${params.toString()}` : ''}`, { scroll: false });
    }, 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `router` is stable across renders; re-running on it would refire on every navigation.
  }, [rawQuery]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Search</h1>
      <p className="mt-1 text-sm text-text-secondary">
        Search across businesses, jobs, and member profiles.
        {!useAlgolia && ' Powered by this site’s own directory search.'}
      </p>

      {!useAlgolia && (
        <div className="relative mt-6">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4.5 -translate-y-1/2 text-foreground/40" />
          <input
            value={rawQuery}
            onChange={(e) => setRawQuery(e.target.value)}
            placeholder="Search businesses, jobs, members..."
            className="w-full rounded-lg border border-border bg-background py-2.5 pr-4 pl-10 text-sm text-foreground outline-none focus:border-primary"
          />
        </div>
      )}

      <div className="mt-8">
        {useAlgolia ? <AlgoliaInstantSearchPanel initialQuery={initialQuery} /> : <NativeSearchResults query={query} />}
      </div>
    </div>
  );
}
