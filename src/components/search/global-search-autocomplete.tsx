'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import type { inferRouterOutputs } from '@trpc/server';
import { Search as SearchIcon, Loader2, Building2, Briefcase, User } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { isAlgoliaConfiguredClient, ALGOLIA_CLIENT_INDICES } from '@/lib/algolia-client';
import type { AppRouter } from '@/server/trpc/root';

// Algolia Search Engine (BLOCKERS.md #248) — the real, cross-entity
// (business/job/member) autocomplete this brief asks for. The header's
// two "Search" buttons (desktop, in the `hidden md:flex` action
// cluster, and mobile, inside the expanded hamburger menu) were both
// genuinely dead — `<button aria-label="Search">` with no `onClick`
// and no `href` at all — before this change; this component is what
// they now open.
//
// Native (`search.suggest`, src/server/trpc/routers/search.ts) is the
// real, always-working default, with zero external dependency — it's
// what every real user in this environment sees today. When real
// Algolia credentials exist (`isAlgoliaConfiguredClient()` — checks
// the two NEXT_PUBLIC_ vars, inert/false everywhere right now), the
// exact same UI instead calls `getAlgoliaResults` (the brief's own
// named helper, from `@algolia/autocomplete-preset-algolia`) against
// the 3 indices `src/lib/algolia.ts` keeps in sync — never the other
// way around, and never a hard requirement for this component to work.

// Derives its type from the real `search.suggest` tRPC procedure's own
// inferred output (same `inferRouterOutputs<AppRouter>` pattern already
// used by ReviewLegalSection.tsx/business-comparison-view.tsx) rather
// than a hand-maintained duplicate type that could quietly drift out of
// sync with search.ts's own procedure shape.
type RouterOutputs = inferRouterOutputs<AppRouter>;
type SuggestData = RouterOutputs['search']['suggest'];

type AlgoliaHit = {
  objectID: string;
  name?: string;
  title?: string;
  company?: string;
  occupation?: string;
  category?: string;
  area?: string;
  emirate?: string;
};

// Calls algoliasearch v5's own native multi-query `client.search()`
// directly rather than `@algolia/autocomplete-preset-algolia`'s
// `getAlgoliaResults` (the brief's own named helper): that helper
// returns a `RequesterDescription` meant to be plugged into
// `@algolia/autocomplete-core`'s imperative `getSources`/`getItems`
// wiring (autocomplete-js's own DOM-owning integration), not a
// standalone awaitable fetch — it doesn't fit this component's
// React-state-driven shape. `client.search({ requests: [...] })` is
// the same real, current, multi-index Algolia Search API (one HTTP
// call for all 3 indices) that `getAlgoliaResults` itself calls under
// the hood, just used directly.
async function fetchAlgoliaSuggestions(query: string): Promise<SuggestData | null> {
  if (!isAlgoliaConfiguredClient()) return null;
  try {
    const { algoliasearch } = await import('algoliasearch');
    const client = algoliasearch(process.env.NEXT_PUBLIC_ALGOLIA_APP_ID!, process.env.NEXT_PUBLIC_ALGOLIA_SEARCH_API_KEY!);
    const { results } = await client.search<AlgoliaHit>({
      requests: [
        { indexName: ALGOLIA_CLIENT_INDICES.businesses, query, hitsPerPage: 5 },
        { indexName: ALGOLIA_CLIENT_INDICES.jobs, query, hitsPerPage: 5 },
        { indexName: ALGOLIA_CLIENT_INDICES.profiles, query, hitsPerPage: 5 },
      ],
    });
    const [businessResult, jobResult, memberResult] = results as { hits: AlgoliaHit[] }[];
    return {
      businesses: (businessResult?.hits ?? []).map((h) => ({
        id: h.objectID,
        name: h.name ?? '',
        logoUrl: null,
        category: (h.category ?? '') as SuggestData['businesses'][number]['category'],
        emirate: h.emirate ?? '',
      })),
      jobs: (jobResult?.hits ?? []).map((h) => ({ id: h.objectID, title: h.title ?? '', company: h.company ?? '', area: h.area ?? '' })),
      members: (memberResult?.hits ?? []).map((h) => ({ id: h.objectID, name: h.name ?? '', occupation: h.occupation ?? null, photo: null })),
    };
  } catch (err) {
    // Never breaks the search experience — falls back to `null`, which
    // the caller treats exactly like "no Algolia results yet," not an
    // error state. A misbehaving/unreachable Algolia account must never
    // take down this app's own real search UI.
    console.error('[algolia] autocomplete fetch failed', err);
    return null;
  }
}

function ResultSection({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="mb-2 last:mb-0">
      <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-foreground/50">
        {icon}
        {label}
      </div>
      {children}
    </div>
  );
}

export function GlobalSearchTrigger({ variant = 'desktop' }: { variant?: 'desktop' | 'mobile' }) {
  const [open, setOpen] = useState(false);
  const [rawQuery, setRawQuery] = useState('');
  const [query, setQuery] = useState('');
  const [algoliaResults, setAlgoliaResults] = useState<SuggestData | null>(null);
  // Tracks which query the current `algoliaResults` actually answers,
  // rather than a separate boolean `loading` flag toggled synchronously
  // in the effect body below — this repo's own `react-hooks/set-state-
  // in-effect` rule rejects a direct `setState(true)` as the first
  // statement in an effect (only allows setState from inside an async
  // callback, once real external data has actually landed). Deriving
  // "loading" as "the query changed but the results haven't caught up
  // yet" needs zero synchronous setState calls in the effect at all.
  const [algoliaResultsQuery, setAlgoliaResultsQuery] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const useAlgolia = isAlgoliaConfiguredClient();

  // Same 300ms debounce as advanced-search-browser.tsx's own free-text
  // input, so this doesn't fire a query (native or Algolia) on every
  // single keystroke.
  useEffect(() => {
    const id = setTimeout(() => setQuery(rawQuery.trim()), 300);
    return () => clearTimeout(id);
  }, [rawQuery]);

  const nativeQuery = trpc.search.suggest.useQuery({ query }, { enabled: !useAlgolia && query.length >= 2 });

  const hasQuery = query.length >= 2;

  // Only fetches when there's actually a real query to run — no
  // synchronous setState-on-condition-false branch here (this repo's
  // own `react-hooks/set-state-in-effect` rule rejects that; see
  // advanced-search-browser.tsx's own comment on the same rule). A
  // shrinking/cleared query is instead handled below by `results`
  // itself falling back to `null` once `hasQuery` goes false, so
  // there's nothing to reset here.
  useEffect(() => {
    if (!useAlgolia || !hasQuery) return;
    let cancelled = false;
    fetchAlgoliaSuggestions(query).then((res) => {
      if (!cancelled) {
        setAlgoliaResults(res);
        setAlgoliaResultsQuery(query);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [query, useAlgolia, hasQuery]);

  const results = useAlgolia ? (hasQuery ? algoliaResults : null) : nativeQuery.data;
  const loading = useAlgolia ? hasQuery && algoliaResultsQuery !== query : nativeQuery.isFetching;
  const totalResults = results ? results.businesses.length + results.jobs.length + results.members.length : 0;

  function close() {
    setOpen(false);
    setRawQuery('');
    setQuery('');
  }

  const buttonClassName =
    variant === 'desktop'
      ? 'flex size-8 items-center justify-center rounded-lg text-foreground/70 transition-colors hover:bg-muted hover:text-foreground'
      : // SEO Phase 6.2 task 4 -- matches the mobile menu's other 48x48px touch targets.
        'flex size-12 items-center justify-center rounded-lg text-foreground/70 hover:bg-muted';

  return (
    <>
      <button type="button" aria-label="Search" onClick={() => setOpen(true)} className={buttonClassName}>
        <SearchIcon className="size-4.5" />
      </button>
      <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
        <DialogContent className="top-[12%] w-[calc(100%-2rem)] max-w-xl -translate-y-0 overflow-hidden bg-popover p-0 text-popover-foreground shadow-xl ring-1 ring-foreground/10 sm:top-[15%] rounded-xl">
          <DialogTitle className="sr-only">Search Abu Dhabi Malayalees</DialogTitle>
          <div className="flex items-center gap-3 border-b border-border px-4 py-3">
            <SearchIcon className="size-4.5 shrink-0 text-foreground/50" />
            <input
              ref={inputRef}
              autoFocus
              value={rawQuery}
              onChange={(e) => setRawQuery(e.target.value)}
              placeholder="Search businesses, jobs, members..."
              className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-foreground/40"
            />
            {loading && <Loader2 className="size-4 shrink-0 animate-spin text-foreground/40" />}
          </div>

          <div className="max-h-[60vh] overflow-y-auto p-2">
            {!hasQuery && (
              <p className="px-3 py-6 text-center text-sm text-text-secondary">
                Type at least 2 characters to search across businesses, jobs, and members.
              </p>
            )}
            {hasQuery && !loading && totalResults === 0 && (
              <p className="px-3 py-6 text-center text-sm text-text-secondary">No results for &quot;{query}&quot;.</p>
            )}
            {hasQuery && results && results.businesses.length > 0 && (
              <ResultSection icon={<Building2 className="size-3.5" />} label="Businesses">
                {results.businesses.map((b) => (
                  <Link
                    key={b.id}
                    href={`/business-directory/${b.id}`}
                    onClick={close}
                    className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-muted"
                  >
                    <span className="font-medium text-foreground">{b.name}</span>
                    <span className="shrink-0 text-xs text-text-secondary">{b.emirate}</span>
                  </Link>
                ))}
              </ResultSection>
            )}
            {hasQuery && results && results.jobs.length > 0 && (
              <ResultSection icon={<Briefcase className="size-3.5" />} label="Jobs">
                {results.jobs.map((j) => (
                  <Link
                    key={j.id}
                    href={`/jobs/${j.id}`}
                    onClick={close}
                    className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-muted"
                  >
                    <span className="font-medium text-foreground">{j.title}</span>
                    <span className="shrink-0 text-xs text-text-secondary">{j.company}</span>
                  </Link>
                ))}
              </ResultSection>
            )}
            {hasQuery && results && results.members.length > 0 && (
              <ResultSection icon={<User className="size-3.5" />} label="Members">
                {results.members.map((m) => (
                  <Link
                    key={m.id}
                    href={`/directory/${m.id}`}
                    onClick={close}
                    className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-muted"
                  >
                    <span className="font-medium text-foreground">{m.name}</span>
                    {m.occupation && <span className="shrink-0 text-xs text-text-secondary">{m.occupation}</span>}
                  </Link>
                ))}
              </ResultSection>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
