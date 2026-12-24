'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Tag, Search, SlidersHorizontal, List, Map as MapIcon, LineChart } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import type { RouterOutputs } from '@/lib/trpc/types';
import { authClient } from '@/lib/auth-client';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ClassifiedCard } from '@/components/classifieds/classified-card';
import { SaveSearchButton } from '@/components/classifieds/save-search-button';
import {
  CLASSIFIED_CATEGORY_LABELS,
  CLASSIFIED_CATEGORY_VALUES,
  CLASSIFIED_CONDITION_LABELS,
} from '@/components/classifieds/classified-constants';
import { CLASSIFIED_CONDITION_VALUES, UAE_AREA_VALUES } from '@/server/db/schema/enums';

// Optimization Phase 5 task 1 — `mapbox-gl` itself was already lazy-
// loaded inside classifieds-map.tsx (Classifieds Phase 8.1), but the
// component's own module (plus its static `mapbox-gl.css` import) was
// still part of this page's initial bundle even though most visitors
// never leave the default List View. `ssr: false` is correct, not just
// an optimization: the component needs `window`/a real DOM to mount the
// map at all, so nothing is lost by skipping server rendering for it.
const ClassifiedsMap = dynamic(() => import('@/components/classifieds/classifieds-map').then((m) => m.ClassifiedsMap), {
  ssr: false,
  loading: () => <Skeleton className="h-[500px] rounded-lg" />,
});

// Filter state is read from the URL once at mount (via useSearchParams,
// a hook — not an effect) and written back to the URL whenever it
// changes, so a copied/shared link — or the same link opened fresh in
// a second tab — reproduces the exact same filtered view. Not
// live-synced *between* two already-open tabs (there's no mechanism
// for that short of polling or BroadcastChannel, and the brief's
// "shareable... across browser tabs" reads as "share a URL, open it
// elsewhere," not "two open tabs mirror each other live"). See
// BLOCKERS.md.
export function ClassifiedsBrowser({ initial }: { initial?: RouterOutputs['classifieds']['list'] }) {
  const { data: session } = authClient.useSession();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [searchInput, setSearchInput] = useState(searchParams.get('q') ?? '');
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [category, setCategory] = useState<string | undefined>(searchParams.get('category') ?? undefined);
  const [uaeArea, setUaeArea] = useState<string | undefined>(searchParams.get('area') ?? undefined);
  const [condition, setCondition] = useState<string | undefined>(searchParams.get('condition') ?? undefined);
  const [priceMin, setPriceMin] = useState(searchParams.get('priceMin') ?? '');
  const [priceMax, setPriceMax] = useState(searchParams.get('priceMax') ?? '');
  // SEO Phase 7.9 -- these two were the one real debounce gap in this
  // file: `priceMin`/`priceMax` fed straight from the `<Input>`'s own
  // onChange into `sharedFilters` (and therefore `classifieds.list`'s
  // query key) with no debounce at all, so typing a price fired one
  // tRPC request per keystroke -- unlike `searchInput` right below,
  // which already debounces, and unlike business-directory-browser.tsx's
  // own `minPriceInput`/`maxPriceInput`, which already got this same
  // treatment. Same raw-input-state/committed-state split as `search`.
  const [priceMinInput, setPriceMinInput] = useState(searchParams.get('priceMin') ?? '');
  const [priceMaxInput, setPriceMaxInput] = useState(searchParams.get('priceMax') ?? '');
  const [minRating4Plus, setMinRating4Plus] = useState(searchParams.get('rating') === '4plus');
  const [verifiedOnly, setVerifiedOnly] = useState(searchParams.get('verified') === '1');
  const [page, setPage] = useState(Math.max(1, Number(searchParams.get('page')) || 1));
  // Classifieds Phase 8.1 — Map View toggle. There's no pre-existing
  // list/grid distinction in this component (the "list" the brief
  // presupposes a toggle sits "next to" is just the one card grid
  // below) — see BLOCKERS.md — so this is a two-way List/Map toggle,
  // synced to the URL like every other filter here for a shareable link.
  const [view, setView] = useState<'list' | 'map'>(searchParams.get('view') === 'map' ? 'map' : 'list');
  // Opens by default when a shared link already has advanced filters
  // active, so whoever opens it can see why the results are filtered
  // instead of the panel hiding the reason.
  const [filtersOpen, setFiltersOpen] = useState(
    !!(searchParams.get('condition') || searchParams.get('priceMin') || searchParams.get('priceMax') || searchParams.get('rating') || searchParams.get('verified'))
  );

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  useEffect(() => {
    const id = setTimeout(() => {
      setPriceMin(priceMinInput);
      setPriceMax(priceMaxInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [priceMinInput, priceMaxInput]);

  // Pushes the current filter state into the URL — an external system
  // (browser history/address bar), not local React state, so this is
  // exactly what an effect is for (see the file-level comment above).
  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set('q', search);
    if (category) params.set('category', category);
    if (uaeArea) params.set('area', uaeArea);
    if (condition) params.set('condition', condition);
    if (priceMin) params.set('priceMin', priceMin);
    if (priceMax) params.set('priceMax', priceMax);
    if (minRating4Plus) params.set('rating', '4plus');
    if (verifiedOnly) params.set('verified', '1');
    if (page > 1) params.set('page', String(page));
    if (view === 'map') params.set('view', 'map');
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [search, category, uaeArea, condition, priceMin, priceMax, minRating4Plus, verifiedOnly, page, view, pathname, router]);

  const sharedFilters = {
    search: search || undefined,
    category: category as (typeof CLASSIFIED_CATEGORY_VALUES)[number] | undefined,
    uaeArea: uaeArea as (typeof UAE_AREA_VALUES)[number] | undefined,
    condition: condition as (typeof CLASSIFIED_CONDITION_VALUES)[number] | undefined,
    priceMin: priceMin ? Number(priceMin) : undefined,
    priceMax: priceMax ? Number(priceMax) : undefined,
    minRating4Plus: minRating4Plus || undefined,
    verifiedOnly: verifiedOnly || undefined,
  };

  const { data, isLoading, isFetching } = trpc.classifieds.list.useQuery(
    { page, ...sharedFilters },
    { enabled: view === 'list', initialData: page === 1 && !Object.values(sharedFilters).some(Boolean) ? initial : undefined }
  );

  const activeFilterCount = [condition, priceMin, priceMax, minRating4Plus, verifiedOnly].filter(Boolean).length;
  const currentFilters = { q: search, category, area: uaeArea, condition, priceMin, priceMax, rating: minRating4Plus ? ('4plus' as const) : undefined, verified: verifiedOnly ? ('1' as const) : undefined };

  return (
    <div className="py-12">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-secondary" />
          <Input
            type="search"
            placeholder="Search listings..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="h-11 rounded-lg bg-card pl-9 text-sm"
          />
        </div>
        <Button
          render={<Link href={session?.user ? '/classifieds/new' : '/login?redirect=/classifieds/new'} />}
          className="hidden shrink-0 bg-gold text-gold-foreground hover:bg-gold/85 sm:inline-flex"
        >
          Post a Listing
        </Button>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Select
          value={category ?? 'all'}
          onValueChange={(value) => {
            setCategory(!value || value === 'all' ? undefined : value);
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Category" className="h-10 w-full rounded-lg bg-card">
            <SelectValue placeholder="Any category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any category</SelectItem>
            {CLASSIFIED_CATEGORY_VALUES.map((c) => (
              <SelectItem key={c} value={c}>
                {CLASSIFIED_CATEGORY_LABELS[c]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={uaeArea ?? 'all'}
          onValueChange={(value) => {
            setUaeArea(!value || value === 'all' ? undefined : value);
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Area" className="h-10 w-full rounded-lg bg-card">
            <SelectValue placeholder="Any area" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any area</SelectItem>
            {UAE_AREA_VALUES.map((a) => (
              <SelectItem key={a} value={a}>
                {a}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mb-4 flex items-center gap-1 rounded-lg border border-border bg-card p-1 sm:w-fit">
        <Button
          type="button"
          variant={view === 'list' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setView('list')}
          aria-pressed={view === 'list'}
          className={view === 'list' ? 'flex-1 bg-gold text-gold-foreground hover:bg-gold/85 sm:flex-none' : 'flex-1 sm:flex-none'}
        >
          <List className="size-3.5" />
          List View
        </Button>
        <Button
          type="button"
          variant={view === 'map' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setView('map')}
          aria-pressed={view === 'map'}
          className={view === 'map' ? 'flex-1 bg-gold text-gold-foreground hover:bg-gold/85 sm:flex-none' : 'flex-1 sm:flex-none'}
        >
          <MapIcon className="size-3.5" />
          Map View
        </Button>
      </div>

      <div className="mb-8">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setFiltersOpen((v) => !v)}
            className="mb-3"
          >
            <SlidersHorizontal className="size-3.5" />
            Advanced filters
            {activeFilterCount > 0 && (
              <span className="ml-1 flex size-4.5 items-center justify-center rounded-full bg-gold text-[0.65rem] font-semibold text-gold-foreground">
                {activeFilterCount}
              </span>
            )}
          </Button>
          <SaveSearchButton filters={currentFilters} />
          <Button type="button" variant="outline" size="sm" render={<Link href="/classifieds/analytics" />}>
            <LineChart className="size-3.5" />
            Market Trends
          </Button>
        </div>

        {filtersOpen && (
          <div className="grid grid-cols-1 gap-4 rounded-lg border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-1.5">
              <Label>Condition</Label>
              <Select
                value={condition ?? 'all'}
                onValueChange={(value) => {
                  setCondition(!value || value === 'all' ? undefined : value);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-10 w-full">
                  <SelectValue placeholder="Any condition" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any condition</SelectItem>
                  {CLASSIFIED_CONDITION_VALUES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {CLASSIFIED_CONDITION_LABELS[c]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="priceMin">Min price (AED)</Label>
              <Input
                id="priceMin"
                type="number"
                min={0}
                value={priceMinInput}
                onChange={(e) => setPriceMinInput(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="priceMax">Max price (AED)</Label>
              <Input
                id="priceMax"
                type="number"
                min={0}
                value={priceMaxInput}
                onChange={(e) => setPriceMaxInput(e.target.value)}
              />
            </div>
            <div className="flex flex-col justify-end gap-2 pb-1.5">
              <label className="flex items-center gap-2 text-sm text-gold-foreground">
                <Checkbox
                  checked={minRating4Plus}
                  onCheckedChange={(c) => {
                    setMinRating4Plus(c === true);
                    setPage(1);
                  }}
                />
                4+ stars only
              </label>
              <label className="flex items-center gap-2 text-sm text-gold-foreground">
                <Checkbox
                  checked={verifiedOnly}
                  onCheckedChange={(c) => {
                    setVerifiedOnly(c === true);
                    setPage(1);
                  }}
                />
                Verified sellers only
              </label>
            </div>
          </div>
        )}
      </div>

      <Button
        render={<Link href={session?.user ? '/classifieds/new' : '/login?redirect=/classifieds/new'} />}
        className="mb-8 w-full bg-gold text-gold-foreground hover:bg-gold/85 sm:hidden"
      >
        Post a Listing
      </Button>

      {view === 'map' ? (
        <ClassifiedsMap filters={sharedFilters} />
      ) : isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-56 rounded-lg" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <Tag className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No listings match your search.</p>
        </div>
      ) : (
        <>
          <div
            className={`grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 ${isFetching ? 'opacity-60' : ''}`}
          >
            {data.items.map((item, index) => (
              <ClassifiedCard key={item.id} item={item} index={index} />
            ))}
          </div>

          {data.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <Button
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span className="text-sm text-text-secondary">
                Page {data.page} of {data.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
