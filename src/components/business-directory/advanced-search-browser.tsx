'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { BookmarkPlus, Search, Settings, Sparkles, Store, Trash2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { authClient } from '@/lib/auth-client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BusinessCard } from '@/components/business-directory/business-card';
import { SUPPLIER_TYPE_ICONS, SUPPLIER_TYPE_LABELS } from '@/components/business-directory/supplier-type-badges';
import { UAE_EMIRATE_VALUES, SUPPLIER_TYPE_VALUES, type UaeEmirate, type SupplierType } from '@/server/db/schema/enums';
import { emirateToSlug, slugToEmirate } from '@/lib/emirate-slug';

const SORT_VALUES = ['relevance', 'rating', 'newest', 'distance'] as const;
type SortBy = (typeof SORT_VALUES)[number];
const SORT_LABELS: Record<SortBy, string> = {
  relevance: 'Relevance',
  rating: 'Highest rated',
  newest: 'Newest',
  distance: 'Nearest to me',
};

function parseListParam(value: string | null): string[] {
  return value ? value.split(',').map((s) => s.trim()).filter(Boolean) : [];
}

function parseSortParam(value: string | null): SortBy {
  return (SORT_VALUES as readonly string[]).includes(value ?? '') ? (value as SortBy) : 'relevance';
}

type SavedSearchFilters = {
  searchQuery?: string;
  categorySlugs?: string[];
  emirate?: UaeEmirate;
  supplierTypes?: SupplierType[];
  sortBy?: SortBy;
};

// Business Directory Phase 10.3 -- the dedicated `/business-directory/
// search` page task 2/5 describe: category multi-select, emirate,
// supplier type multi-select, free-text search, and a sort mode, every
// one of them synced two-way into the URL (`?category=steel&emirate=
// dubai&supplier_type=distributor`, task 5's own literal example) --
// unlike `business-directory-browser.tsx`'s own main-directory filters,
// where only emirate/city get that treatment (see that component's own
// comment), this page's whole reason to exist is a shareable search
// link, so every dimension here writes back to the URL.
export function AdvancedSearchBrowser() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: session } = authClient.useSession();
  const utils = trpc.useUtils();

  const [qInput, setQInput] = useState(searchParams.get('q') ?? '');
  const [q, setQ] = useState(searchParams.get('q') ?? '');
  const [categorySlugs, setCategorySlugs] = useState<string[]>(() => parseListParam(searchParams.get('category')));
  const [emirate, setEmirate] = useState<UaeEmirate | undefined>(() => slugToEmirate(searchParams.get('emirate')));
  const [supplierTypes, setSupplierTypes] = useState<string[]>(() => parseListParam(searchParams.get('supplier_type')));
  const [sortBy, setSortBy] = useState<SortBy>(() => parseSortParam(searchParams.get('sort')));
  const [page, setPage] = useState(1);
  // Task 2's "sorting ... distance" needs the *visitor's* own
  // coordinates -- requested lazily (only once "Nearest to me" is
  // actually picked, never on page load) and only ever degrades
  // gracefully server-side if denied/unavailable (see search.ts's own
  // comment on `sortBy:'distance'` with no lat/lng).
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveTitle, setSaveTitle] = useState('');
  const [manageOpen, setManageOpen] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => {
      setQ(qInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [qInput]);

  useEffect(() => {
    if (sortBy !== 'distance' || coords || typeof navigator === 'undefined' || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {
        /* denied or unavailable -- advancedSearch falls back to relevance ordering without lat/lng */
      }
    );
  }, [sortBy, coords]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (categorySlugs.length > 0) params.set('category', categorySlugs.join(','));
    if (emirate) params.set('emirate', emirateToSlug(emirate));
    if (supplierTypes.length > 0) params.set('supplier_type', supplierTypes.join(','));
    if (sortBy !== 'relevance') params.set('sort', sortBy);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deliberately keyed on the filter state only, not searchParams/router/pathname's own identity, to avoid a replace-triggered re-run loop (same pattern business-directory-browser.tsx's own emirate/city sync effect already uses)
  }, [q, categorySlugs, emirate, supplierTypes, sortBy]);

  const { data, isLoading, isFetching } = trpc.search.advancedSearch.useQuery({
    page,
    searchQuery: q || undefined,
    categorySlugs: categorySlugs.length > 0 ? categorySlugs : undefined,
    emirate,
    supplierTypes: supplierTypes.length > 0 ? (supplierTypes as SupplierType[]) : undefined,
    sortBy,
    lat: coords?.lat,
    lng: coords?.lng,
  });

  const suggestions = trpc.search.getSuggestions.useQuery({ query: qInput.trim() || undefined });
  const savedSearches = trpc.search.getSavedSearches.useQuery(undefined, { enabled: !!session?.user });

  const saveSearch = trpc.search.saveSearch.useMutation({
    onSuccess: () => {
      utils.search.getSavedSearches.invalidate();
      setSaveDialogOpen(false);
      setSaveTitle('');
    },
  });
  const deleteSavedSearch = trpc.search.deleteSavedSearch.useMutation({
    onSuccess: () => utils.search.getSavedSearches.invalidate(),
  });

  function applySuggestion(s: { categorySlug: string; emirate: string }) {
    setCategorySlugs([s.categorySlug]);
    const matched = UAE_EMIRATE_VALUES.find((e) => e.toLowerCase() === s.emirate.toLowerCase());
    setEmirate(matched);
    setPage(1);
  }

  function applySavedSearch(filters: unknown) {
    const f = (filters ?? {}) as SavedSearchFilters;
    setQInput(f.searchQuery ?? '');
    setQ(f.searchQuery ?? '');
    setCategorySlugs(f.categorySlugs ?? []);
    setEmirate(f.emirate);
    setSupplierTypes(f.supplierTypes ?? []);
    setSortBy(f.sortBy ?? 'relevance');
    setPage(1);
  }

  function onSaveSubmit(e: FormEvent) {
    e.preventDefault();
    if (!saveTitle.trim()) return;
    saveSearch.mutate({
      title: saveTitle.trim(),
      filters: {
        searchQuery: q || undefined,
        categorySlugs: categorySlugs.length > 0 ? categorySlugs : undefined,
        emirate,
        supplierTypes: supplierTypes.length > 0 ? (supplierTypes as SupplierType[]) : undefined,
        sortBy,
      },
    });
  }

  const categoryFacets = data?.facets.categories;
  const emirateFacets = data?.facets.emirates;
  const supplierTypeFacets = data?.facets.supplierTypes;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 lg:flex-row">
      <div className="flex-1">
        <div className="relative mb-3">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-secondary" />
          <Input
            type="search"
            placeholder="Search businesses, products, services..."
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            className="h-11 rounded-lg bg-card pl-9 text-sm"
          />
        </div>

        {/* Task 3 -- smart suggestions, e.g. "Building Materials in
            Dubai." Shown as clickable chips whenever any real
            suggestion exists (query-matched while typing, popular
            combos otherwise) -- see search.ts's own getSuggestions
            comment for the ranking logic. */}
        {!!suggestions.data?.length && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1 text-xs text-text-secondary">
              <Sparkles className="size-3.5" />
              {qInput.trim().length >= 2 ? 'Suggestions' : 'Popular searches'}:
            </span>
            {suggestions.data.map((s) => (
              <button
                key={`${s.categoryId}-${s.emirate}`}
                type="button"
                onClick={() => applySuggestion(s)}
                className="rounded-full border border-border bg-card px-3 py-1 text-xs text-foreground hover:border-gold hover:text-gold"
              >
                {s.label}
              </button>
            ))}
          </div>
        )}

        <div className="mb-6 flex flex-wrap items-center gap-3">
          <Select
            value={sortBy}
            onValueChange={(v) => {
              if (!v) return;
              setSortBy(v as SortBy);
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10 w-full rounded-lg bg-card sm:w-56">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              {SORT_VALUES.map((s) => (
                <SelectItem key={s} value={s}>
                  Sort: {SORT_LABELS[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {session?.user && (
            <Button type="button" variant="outline" size="sm" onClick={() => setSaveDialogOpen(true)}>
              <BookmarkPlus className="size-3.5" />
              Save this search
            </Button>
          )}
          {session?.user && !!savedSearches.data?.length && (
            <Button type="button" variant="ghost" size="sm" onClick={() => setManageOpen(true)}>
              <Settings className="size-3.5" />
              Saved searches ({savedSearches.data.length})
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-44 rounded-lg" />
            ))}
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <Store className="size-10 text-text-secondary" strokeWidth={1.5} />
            <p className="text-text-secondary">No businesses match your search.</p>
          </div>
        ) : (
          <>
            <p className="mb-3 text-sm text-text-secondary">{data.total} business{data.total === 1 ? '' : 'es'} found</p>
            <div className={`grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 ${isFetching ? 'opacity-60' : ''}`}>
              {data.items.map((business) => (
                <BusinessCard key={business.id} business={business} />
              ))}
            </div>

            {data.totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-3">
                <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                  Previous
                </Button>
                <span className="text-sm text-text-secondary">
                  Page {data.page} of {data.totalPages}
                </span>
                <Button variant="outline" disabled={page >= data.totalPages} onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}>
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Facet sidebar -- category/emirate/supplier-type, each option's
          count reflecting every *other* current filter (see search.ts's
          own buildConditions comment), so picking one narrows the next
          option's own numbers live rather than showing static totals. */}
      <aside className="flex w-full flex-col gap-6 sm:w-64">
        <div>
          <h2 className="mb-2 text-sm font-semibold text-foreground">Category</h2>
          {!categoryFacets ? (
            <div className="flex flex-col gap-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-6 rounded" />
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {categoryFacets.map((c) => (
                <Label key={c.id} className="flex w-fit cursor-pointer items-center gap-2 text-sm text-text-secondary">
                  <Checkbox
                    checked={categorySlugs.includes(c.slug)}
                    onCheckedChange={(checked) => {
                      setCategorySlugs((prev) => (checked === true ? [...prev, c.slug] : prev.filter((s) => s !== c.slug)));
                      setPage(1);
                    }}
                  />
                  {c.name}
                  <span className="text-xs opacity-70">({c.count})</span>
                </Label>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="mb-2 text-sm font-semibold text-foreground">Emirate</h2>
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => {
                setEmirate(undefined);
                setPage(1);
              }}
              className={`w-fit rounded-lg px-2 py-1 text-left text-sm ${!emirate ? 'bg-gold/10 text-gold' : 'text-text-secondary hover:text-foreground'}`}
            >
              All emirates
            </button>
            {UAE_EMIRATE_VALUES.map((e) => {
              const facetCount = emirateFacets?.find((f) => f.value === e)?.count;
              return (
                <button
                  key={e}
                  type="button"
                  onClick={() => {
                    setEmirate(e);
                    setPage(1);
                  }}
                  className={`w-fit rounded-lg px-2 py-1 text-left text-sm ${emirate === e ? 'bg-gold/10 text-gold' : 'text-text-secondary hover:text-foreground'}`}
                >
                  {e}
                  {facetCount != null && <span className="ml-1 text-xs opacity-70">({facetCount})</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h2 className="mb-2 text-sm font-semibold text-foreground">Supplier type</h2>
          <div className="flex flex-col gap-1.5">
            {SUPPLIER_TYPE_VALUES.map((type) => {
              const Icon = SUPPLIER_TYPE_ICONS[type];
              const facetCount = supplierTypeFacets?.find((f) => f.value === type)?.count;
              return (
                <Label key={type} className="flex w-fit cursor-pointer items-center gap-1.5 text-sm text-text-secondary">
                  <Checkbox
                    checked={supplierTypes.includes(type)}
                    onCheckedChange={(checked) => {
                      setSupplierTypes((prev) => (checked === true ? [...prev, type] : prev.filter((t) => t !== type)));
                      setPage(1);
                    }}
                  />
                  <Icon className="size-3.5" strokeWidth={1.75} />
                  {SUPPLIER_TYPE_LABELS[type]}
                  {facetCount != null && <span className="text-xs opacity-70">({facetCount})</span>}
                </Label>
              );
            })}
          </div>
        </div>
      </aside>

      <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
        <DialogContent className="w-[92vw] max-w-sm rounded-xl bg-card p-6">
          <DialogTitle>Save this search</DialogTitle>
          <form onSubmit={onSaveSubmit} className="mt-4 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="search-title">Name</Label>
              <Input
                id="search-title"
                value={saveTitle}
                onChange={(e) => setSaveTitle(e.target.value)}
                placeholder="e.g. Steel Pipes in Abu Dhabi"
                autoFocus
                required
              />
            </div>
            {saveSearch.error && <p className="text-sm text-error">{saveSearch.error.message}</p>}
            <Button type="submit" disabled={saveSearch.isPending} className="bg-gold text-foreground hover:bg-gold/85">
              {saveSearch.isPending ? 'Saving...' : 'Save search'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={manageOpen} onOpenChange={setManageOpen}>
        <DialogContent className="max-h-[85vh] w-[92vw] max-w-lg overflow-y-auto rounded-xl bg-card p-6">
          <DialogTitle>Saved searches</DialogTitle>
          <div className="mt-4 flex flex-col gap-3">
            {!savedSearches.data?.length && <p className="text-sm text-text-secondary">No saved searches yet.</p>}
            {savedSearches.data?.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2 rounded-lg border border-border p-3">
                <button
                  type="button"
                  onClick={() => {
                    applySavedSearch(s.queryFilters);
                    setManageOpen(false);
                  }}
                  className="min-w-0 flex-1 truncate text-left text-sm font-medium text-foreground hover:text-gold"
                >
                  {s.title}
                </button>
                <Button
                  variant="destructive"
                  size="icon-sm"
                  aria-label="Delete saved search"
                  onClick={() => {
                    if (confirm(`Delete saved search "${s.title}"?`)) deleteSavedSearch.mutate({ id: s.id });
                  }}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
