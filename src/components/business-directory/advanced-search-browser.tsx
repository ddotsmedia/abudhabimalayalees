'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { BookmarkPlus, History, Layers, List, Map as MapIcon, Mic, Scale, Search, Settings, Sparkles, Store, Trash2, X } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { authClient } from '@/lib/auth-client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AdvancedBusinessCard, TEAL, type AdvancedBusinessCardData } from '@/components/business-directory/advanced-business-card';
import { BusinessDirectoryMap } from '@/components/business-directory/business-directory-map';
import { SUPPLIER_TYPE_ICONS, SUPPLIER_TYPE_LABELS } from '@/components/business-directory/supplier-type-badges';
import { AMENITY_LABELS, AMENITY_VALUES, type Amenity } from '@/lib/business-amenities';
import { CATEGORY_LABELS } from '@/components/business-directory/business-card';
import { UAE_EMIRATE_VALUES, SUPPLIER_TYPE_VALUES, type UaeEmirate, type SupplierType, type BUSINESS_CATEGORY_VALUES } from '@/server/db/schema/enums';
import { emirateToSlug, slugToEmirate } from '@/lib/emirate-slug';

const SORT_VALUES = ['relevance', 'rating', 'newest', 'distance', 'trending', 'mostReviewed'] as const;
type SortBy = (typeof SORT_VALUES)[number];
const SORT_LABELS: Record<SortBy, string> = {
  relevance: 'Relevance',
  rating: 'Highest rated',
  newest: 'Newest',
  distance: 'Nearest to me',
  trending: 'Trending',
  mostReviewed: 'Most reviewed',
};

const MIN_RATING_VALUES = [4.5, 4.0, 3.5] as const;
const PRICE_RANGE_VALUES = ['$', '$$', '$$$', '$$$$'] as const;
const MAX_COMPARE = 3;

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
  category?: (typeof BUSINESS_CATEGORY_VALUES)[number];
  minRating?: number;
  priceRange?: string;
  amenities?: string[];
  openNow?: boolean;
  verifiedOnly?: boolean;
};

// Advanced Business Directory Listing Page -- rebuild of Business
// Directory Phase 10.3's `/business-directory/search` page. Keeps that
// page's own URL-sync/saved-search/suggestions machinery (a shareable
// search link is still this page's whole reason to exist) and layers on
// the approved "prioritized core set": rich cards, faceted filters incl.
// amenities/hours/rating/price/verified, infinite scroll, save/compare,
// a map view (mapbox-gl), and an AI natural-language search bar --
// see BLOCKERS.md for the exact scope-down this session's own
// AskUserQuestion resolved. Deferred-items follow-up session added the
// rest of that scope-down: voice search (Web Speech API, feature-
// detected, feeds the same AI parse path below), PDF export (compare
// page), an hourly trending-score cron, a map heat map + radius-draw
// tool (business-directory-map.tsx), and cross-device search-history
// sync (server-stored per user, not localStorage).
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

  // Advanced Business Directory Listing Page's own new filter dimensions
  // -- deliberately NOT synced into the URL (unlike the 4 above, which
  // predate this phase's own shareable-link contract) to keep this
  // phase additive rather than redefining that contract's existing
  // shape; every one of them still round-trips through save-search.
  const [minRating, setMinRating] = useState<(typeof MIN_RATING_VALUES)[number] | undefined>();
  const [priceRange, setPriceRange] = useState<string | undefined>();
  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const [openNow, setOpenNow] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  // Set only by the AI search bar below (`businesses.category`, distinct
  // from `categorySlugs`'s own product taxonomy -- see search.ts's own
  // header comment) -- no sidebar facet of its own in this phase, same
  // "AI-only for now" scope this session's own BLOCKERS.md documents.
  const [aiCategory, setAiCategory] = useState<(typeof BUSINESS_CATEGORY_VALUES)[number] | undefined>();

  const [page, setPage] = useState(1);
  const [items, setItems] = useState<AdvancedBusinessCardData[]>([]);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveTitle, setSaveTitle] = useState('');
  const [manageOpen, setManageOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  // Deferred-items follow-up -- radius-draw tool. Owned here (not
  // inside BusinessDirectoryMap) since it needs to fold into the same
  // `filters` object the map's own `getMapListings` query already
  // reads -- the map component only picks the center/radius and
  // bubbles it up via `onRadiusFilterChange`.
  const [mapRadius, setMapRadius] = useState<{ lat: number; lng: number; radiusKm: 5 | 10 | 20 } | undefined>();
  const [compareMode, setCompareMode] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  // Client-side-only overlay -- see advancedSearch's own server-computed
  // `isFavorited`, which only reflects whatever page most recently
  // loaded. Toggling a favorite while 2+ pages are already accumulated
  // (infinite scroll) must not silently go stale on the earlier pages,
  // so the toggle mutation's own result is tracked here instead of
  // relying on a re-fetch to reconcile every accumulated page.
  const [favoriteOverrides, setFavoriteOverrides] = useState<Record<string, boolean>>({});
  const [aiQuery, setAiQuery] = useState('');
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  // Deferred-items follow-up -- voice search. Feature-detected once on
  // mount rather than gating render on `typeof window` every render;
  // Safari/older browsers only ship the vendor-prefixed constructor
  // (same reasoning `share-button.tsx`'s own `navigator.share` feature
  // check already establishes elsewhere in this app), and this API has
  // no server-render equivalent at all, so the mic button is simply
  // absent rather than shown-then-broken when unsupported.
  const speechRecognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  // Lazy initializer (not an effect) -- this repo's own
  // `react-hooks/set-state-in-effect` rule rejects a synchronous
  // setState in an effect body; feature detection has nothing to
  // "synchronize with an external system" over time, it just needs to
  // run once before first render.
  const [voiceSupported, setVoiceSupported] = useState(false);
  // detected after mount so server and first client render match (fixes React #418)
  useEffect(() => {
    setVoiceSupported(!!(window.SpeechRecognition || window.webkitSpeechRecognition));
  }, []);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deliberately keyed on the filter state only, not searchParams/router/pathname's own identity, to avoid a replace-triggered re-run loop
  }, [q, categorySlugs, emirate, supplierTypes, sortBy]);

  // Every filter dimension resets to page 1 -- infinite scroll only ever
  // accumulates forward from a fresh page 1, never mid-stream. Adjusted
  // during render (React's own sanctioned "adjusting state when a value
  // changes" pattern -- react.dev/learn/you-might-not-need-an-effect#adjusting-state-when-a-prop-changes),
  // not inside a useEffect body -- this repo's `react-hooks/set-state-in-effect`
  // lint rule rejects the latter (hit repeatedly this session, see
  // BLOCKERS.md's established fixes).
  const filtersKey = JSON.stringify([q, categorySlugs, emirate, supplierTypes, sortBy, minRating, priceRange, amenities, openNow, verifiedOnly, aiCategory]);
  const [prevFiltersKey, setPrevFiltersKey] = useState(filtersKey);
  if (filtersKey !== prevFiltersKey) {
    setPrevFiltersKey(filtersKey);
    setPage(1);
  }

  const queryInput = {
    page,
    searchQuery: q || undefined,
    categorySlugs: categorySlugs.length > 0 ? categorySlugs : undefined,
    emirate,
    supplierTypes: supplierTypes.length > 0 ? (supplierTypes as SupplierType[]) : undefined,
    sortBy,
    lat: coords?.lat,
    lng: coords?.lng,
    category: aiCategory,
    minRating,
    priceRange,
    amenities: amenities.length > 0 ? amenities : undefined,
    openNow: openNow || undefined,
    verifiedOnly: verifiedOnly || undefined,
  };

  const { data, isLoading, isFetching } = trpc.search.advancedSearch.useQuery(queryInput);

  // Same render-phase adjustment pattern as the page-reset above --
  // `data` changing identity means a fresh page landed from the query
  // cache, and the accumulator should merge (or reset for page 1)
  // synchronously rather than via a useEffect body.
  const [prevData, setPrevData] = useState(data);
  if (data && data !== prevData) {
    setPrevData(data);
    setItems((prev) => (data.page === 1 ? data.items : [...prev, ...data.items.filter((it) => !prev.some((p) => p.id === it.id))]));
  }

  useEffect(() => {
    if (viewMode !== 'list' || !data || page >= data.totalPages) return;
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isFetching) setPage((p) => p + 1);
      },
      { rootMargin: '400px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [viewMode, data, page, isFetching]);

  const suggestions = trpc.search.getSuggestions.useQuery({ query: qInput.trim() || undefined });
  const savedSearches = trpc.search.getSavedSearches.useQuery(undefined, { enabled: !!session?.user });
  const favoriteIds = trpc.businesses.getMyFavoriteIds.useQuery(undefined, { enabled: !!session?.user });
  const searchHistory = trpc.search.getSearchHistory.useQuery(undefined, { enabled: !!session?.user });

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
  const logSearch = trpc.search.logSearch.useMutation({
    onSuccess: () => utils.search.getSearchHistory.invalidate(),
  });
  const clearSearchHistory = trpc.search.clearSearchHistory.useMutation({
    onSuccess: () => utils.search.getSearchHistory.invalidate(),
  });

  // Deferred-items follow-up -- "cross-device search history sync."
  // Logs a real, fresh (page 1) search once results land, never a
  // per-keystroke debounce tick -- same "log the search, not every
  // intermediate state" posture as this router's own anonymous
  // searchQueryLog insert. Skipped entirely for a signed-out visitor
  // (nothing to key history to) and for the filter-less default load
  // (nothing worth remembering).
  useEffect(() => {
    if (!data || data.page !== 1 || !session?.user) return;
    const hasFilter = !!(q || categorySlugs.length > 0 || emirate || supplierTypes.length > 0 || minRating || priceRange || amenities.length > 0 || openNow || verifiedOnly || aiCategory);
    if (!hasFilter) return;
    logSearch.mutate({
      searchQuery: q || undefined,
      filters: {
        searchQuery: q || undefined,
        categorySlugs: categorySlugs.length > 0 ? categorySlugs : undefined,
        emirate,
        supplierTypes: supplierTypes.length > 0 ? (supplierTypes as SupplierType[]) : undefined,
        sortBy,
        category: aiCategory,
        minRating,
        priceRange,
        amenities: amenities.length > 0 ? amenities : undefined,
        openNow: openNow || undefined,
        verifiedOnly: verifiedOnly || undefined,
      },
      resultCount: data.total,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on `data` landing, not on `logSearch`'s own per-render mutation object identity
  }, [data, session?.user]);
  const toggleFavorite = trpc.businesses.toggleFavorite.useMutation({
    onSuccess: (result, variables) => {
      setFavoriteOverrides((prev) => ({ ...prev, [variables.businessId]: result.favorited }));
      utils.businesses.getMyFavoriteIds.invalidate();
    },
  });
  const parseQuery = trpc.search.parseNaturalLanguageQuery.useMutation();

  function applySuggestion(s: { categorySlug: string; emirate: string }) {
    setCategorySlugs([s.categorySlug]);
    const matched = UAE_EMIRATE_VALUES.find((e) => e.toLowerCase() === s.emirate.toLowerCase());
    setEmirate(matched);
  }

  function applySavedSearch(filters: unknown) {
    const f = (filters ?? {}) as SavedSearchFilters;
    setQInput(f.searchQuery ?? '');
    setQ(f.searchQuery ?? '');
    setCategorySlugs(f.categorySlugs ?? []);
    setEmirate(f.emirate);
    setSupplierTypes(f.supplierTypes ?? []);
    setSortBy(f.sortBy ?? 'relevance');
    setAiCategory(f.category);
    setMinRating(f.minRating as (typeof MIN_RATING_VALUES)[number] | undefined);
    setPriceRange(f.priceRange);
    setAmenities((f.amenities as Amenity[]) ?? []);
    setOpenNow(!!f.openNow);
    setVerifiedOnly(!!f.verifiedOnly);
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
        category: aiCategory,
        minRating,
        priceRange,
        amenities: amenities.length > 0 ? amenities : undefined,
        openNow: openNow || undefined,
        verifiedOnly: verifiedOnly || undefined,
      },
    });
  }

  // Task's own "AI understands intent, location, category, time" search
  // bar. Degrades to a plain keyword search (same as typing directly
  // into the main box) whenever the AI call itself returns `null` --
  // see search.ts's own parseNaturalLanguageQuery comment. Extracted
  // from the form's own submit handler so the voice-search mic button
  // below can feed a recognized transcript through the exact same path
  // -- `aiQuery` state update is async, so a transcript string is passed
  // straight through here rather than relying on a state read.
  async function runAiSearch(query: string) {
    if (!query) return;
    setAiNotice(null);
    const parsed = await parseQuery.mutateAsync({ query });
    if (!parsed) {
      setQInput(query);
      setQ(query);
      setAiNotice('AI search isn’t configured right now -- searched as plain keywords instead.');
      return;
    }
    setQInput(parsed.searchQuery ?? '');
    setQ(parsed.searchQuery ?? '');
    if (parsed.category) setAiCategory(parsed.category);
    if (parsed.openNow) setOpenNow(true);
    if (parsed.amenities.length > 0) setAmenities((prev) => [...new Set([...prev, ...(parsed.amenities as Amenity[])])]);
    if (parsed.minRating != null) {
      const nearest = MIN_RATING_VALUES.reduce((best, v) => (Math.abs(v - parsed.minRating!) < Math.abs(best - parsed.minRating!) ? v : best));
      setMinRating(nearest);
    }
    setAiNotice(
      `Searched for "${query}"${parsed.category ? ` in ${CATEGORY_LABELS[parsed.category] ?? parsed.category}` : ''}${parsed.openNow ? ', open now' : ''}${parsed.amenities.length > 0 ? `, with ${parsed.amenities.map((a) => AMENITY_LABELS[a as Amenity]).join(', ')}` : ''}.`
    );
  }

  function onAiSearchSubmit(e: FormEvent) {
    e.preventDefault();
    void runAiSearch(aiQuery.trim());
  }

  // Deferred-items follow-up -- voice search. Starts the browser's own
  // speech recognizer, feeds the recognized transcript into `aiQuery`
  // (so the visitor sees what was heard, same as if they'd typed it)
  // and straight into `runAiSearch`. No server-side speech-to-text --
  // the Web Speech API's recognition itself already runs client-side
  // (task's own "Use Web Speech API (client-side) for speech-to-text").
  function onVoiceSearchClick() {
    if (listening) {
      speechRecognitionRef.current?.stop();
      return;
    }
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) return;
    const recognition = new Ctor();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      if (transcript) {
        setAiQuery(transcript);
        void runAiSearch(transcript);
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    speechRecognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  }

  function toggleCompare(id: string) {
    setCompareIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : prev.length >= MAX_COMPARE ? prev : [...prev, id]));
  }

  const decoratedItems: AdvancedBusinessCardData[] = useMemo(
    () => items.map((it) => ({ ...it, isFavorited: favoriteOverrides[it.id] ?? favoriteIds.data?.includes(it.id) ?? it.isFavorited })),
    [items, favoriteOverrides, favoriteIds.data]
  );

  const categoryFacets = data?.facets.categories;
  const emirateFacets = data?.facets.emirates;
  const supplierTypeFacets = data?.facets.supplierTypes;
  const amenityFacets = data?.facets.amenities;
  const ratingFacets = data?.facets.ratings;
  const priceRangeFacets = data?.facets.priceRanges;

  const activeFilterChips: { key: string; label: string; onRemove: () => void }[] = [
    ...(aiCategory ? [{ key: 'aiCategory', label: CATEGORY_LABELS[aiCategory] ?? aiCategory, onRemove: () => setAiCategory(undefined) }] : []),
    ...(minRating ? [{ key: 'rating', label: `${minRating}+ stars`, onRemove: () => setMinRating(undefined) }] : []),
    ...(priceRange ? [{ key: 'price', label: priceRange, onRemove: () => setPriceRange(undefined) }] : []),
    ...(openNow ? [{ key: 'openNow', label: 'Open now', onRemove: () => setOpenNow(false) }] : []),
    ...(verifiedOnly ? [{ key: 'verified', label: 'Verified only', onRemove: () => setVerifiedOnly(false) }] : []),
    ...amenities.map((a) => ({ key: `amenity-${a}`, label: AMENITY_LABELS[a], onRemove: () => setAmenities((prev) => prev.filter((x) => x !== a)) })),
  ];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 lg:flex-row">
      <div className="flex-1">
        {/* AI natural-language search bar -- task's own "AI-Powered Smart
            Filtering." Separate from the plain keyword box below so a
            visitor can still type a literal keyword search without
            invoking the AI parse round-trip. */}
        <form onSubmit={onAiSearchSubmit} className="mb-3 flex items-center gap-2 rounded-lg border p-1.5" style={{ borderColor: `${TEAL}55` }}>
          <Sparkles className="ml-2 size-4 shrink-0" style={{ color: TEAL }} />
          <Input
            value={aiQuery}
            onChange={(e) => setAiQuery(e.target.value)}
            placeholder='Try "cozy cafes open now in Dubai with WiFi"'
            className="h-9 flex-1 border-0 bg-transparent shadow-none focus-visible:ring-0"
          />
          {voiceSupported && (
            <button
              type="button"
              onClick={onVoiceSearchClick}
              aria-label={listening ? 'Stop voice search' : 'Search by voice'}
              aria-pressed={listening}
              className="flex size-9 shrink-0 items-center justify-center rounded-full"
              style={listening ? { backgroundColor: TEAL, color: 'white' } : { color: TEAL }}
            >
              <Mic className={`size-4 ${listening ? 'animate-pulse' : ''}`} />
            </button>
          )}
          <Button type="submit" disabled={parseQuery.isPending || !aiQuery.trim()} className="text-white hover:opacity-90" style={{ backgroundColor: TEAL }}>
            {parseQuery.isPending ? 'Thinking...' : 'AI Search'}
          </Button>
        </form>
        {listening && <p className="mb-4 text-xs text-text-secondary">Listening...</p>}
        {aiNotice && (
          <p className="mb-4 rounded-md bg-muted px-3 py-2 text-xs text-text-secondary">{aiNotice}</p>
        )}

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

        {/* Deferred-items follow-up -- cross-device search history.
            Shown only while the box is empty (same "don't clutter an
            active search" posture as the suggestions block right
            below), and only for a signed-in visitor -- history is
            server-stored per user, not a per-device localStorage list,
            so it's unavailable (not merely empty) when signed out. */}
        {!qInput.trim() && session?.user && !!searchHistory.data?.length && (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1 text-xs text-text-secondary">
              <History className="size-3.5" />
              Recent searches:
            </span>
            {searchHistory.data.slice(0, 6).map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => applySavedSearch(h.filters)}
                className="rounded-full border px-3 py-1 text-xs text-foreground hover:opacity-80"
                style={{ borderColor: `${TEAL}55` }}
              >
                {h.searchQuery || 'Filtered search'}
              </button>
            ))}
            <button
              type="button"
              onClick={() => clearSearchHistory.mutate()}
              className="text-xs text-text-secondary underline underline-offset-2 hover:opacity-80"
            >
              Clear
            </button>
          </div>
        )}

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
                className="rounded-full border px-3 py-1 text-xs text-foreground hover:opacity-80"
                style={{ borderColor: `${TEAL}55` }}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}

        {activeFilterChips.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-1.5">
            {activeFilterChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onRemove}
                className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-white hover:opacity-90"
                style={{ backgroundColor: TEAL }}
              >
                {chip.label}
                <X className="size-3" />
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

          <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className="flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium"
              style={viewMode === 'list' ? { backgroundColor: TEAL, color: 'white' } : undefined}
            >
              <List className="size-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className="flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium"
              style={viewMode === 'map' ? { backgroundColor: TEAL, color: 'white' } : undefined}
            >
              <MapIcon className="size-3.5" />
              Map
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setCompareMode((v) => !v);
              setCompareIds([]);
            }}
            className="gap-1.5"
            style={compareMode ? { borderColor: TEAL, color: TEAL } : undefined}
          >
            <Scale className="size-3.5" />
            {compareMode ? 'Cancel compare' : 'Compare'}
          </Button>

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

        {viewMode === 'map' ? (
          <BusinessDirectoryMap
            filters={{
              searchQuery: q || undefined,
              categorySlugs: categorySlugs.length > 0 ? categorySlugs : undefined,
              emirate,
              supplierTypes: supplierTypes.length > 0 ? (supplierTypes as SupplierType[]) : undefined,
              category: aiCategory,
              minRating,
              priceRange,
              amenities: amenities.length > 0 ? amenities : undefined,
              openNow: openNow || undefined,
              verifiedOnly: verifiedOnly || undefined,
              ...mapRadius,
            }}
            onRadiusFilterChange={setMapRadius}
          />
        ) : isLoading && page === 1 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-52 rounded-lg" />
            ))}
          </div>
        ) : decoratedItems.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <Store className="size-10 text-text-secondary" strokeWidth={1.5} />
            <p className="text-text-secondary">No businesses match your search.</p>
          </div>
        ) : (
          <>
            <p className="mb-3 text-sm text-text-secondary">{data?.total ?? 0} business{data?.total === 1 ? '' : 'es'} found</p>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {decoratedItems.map((business) => (
                <AdvancedBusinessCard
                  key={business.id}
                  business={business}
                  onToggleFavorite={session?.user ? (id) => toggleFavorite.mutate({ businessId: id }) : undefined}
                  favoritePending={toggleFavorite.isPending}
                  compareMode={compareMode}
                  isSelected={compareIds.includes(business.id)}
                  onToggleCompare={toggleCompare}
                  compareDisabled={compareIds.length >= MAX_COMPARE}
                />
              ))}
            </div>
            <div ref={sentinelRef} className="h-4" />
            {isFetching && page > 1 && (
              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-52 rounded-lg" />
                ))}
              </div>
            )}
            {data && page >= data.totalPages && (
              <p className="mt-8 text-center text-sm text-text-secondary">You&apos;ve reached the end of the results.</p>
            )}
          </>
        )}
      </div>

      {/* Facet sidebar -- every option's count reflects every *other*
          current filter (see search.ts's own buildConditions comment). */}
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
              onClick={() => setEmirate(undefined)}
              className="w-fit rounded-lg px-2 py-1 text-left text-sm"
              style={!emirate ? { backgroundColor: `${TEAL}1A`, color: TEAL } : undefined}
            >
              All emirates
            </button>
            {UAE_EMIRATE_VALUES.map((e) => {
              const facetCount = emirateFacets?.find((f) => f.value === e)?.count;
              return (
                <button
                  key={e}
                  type="button"
                  onClick={() => setEmirate(e)}
                  className="w-fit rounded-lg px-2 py-1 text-left text-sm"
                  style={emirate === e ? { backgroundColor: `${TEAL}1A`, color: TEAL } : undefined}
                >
                  {e}
                  {facetCount != null && <span className="ml-1 text-xs opacity-70">({facetCount})</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h2 className="mb-2 text-sm font-semibold text-foreground">Rating</h2>
          <div className="flex flex-col gap-1.5">
            {MIN_RATING_VALUES.map((threshold) => {
              const facetCount = ratingFacets?.find((f) => f.value === threshold)?.count;
              return (
                <Label key={threshold} className="flex w-fit cursor-pointer items-center gap-2 text-sm text-text-secondary">
                  <Checkbox checked={minRating === threshold} onCheckedChange={(checked) => setMinRating(checked === true ? threshold : undefined)} />
                  {threshold}+ stars
                  {facetCount != null && <span className="text-xs opacity-70">({facetCount})</span>}
                </Label>
              );
            })}
          </div>
        </div>

        <div>
          <h2 className="mb-2 text-sm font-semibold text-foreground">Price range</h2>
          <div className="flex flex-wrap gap-1.5">
            {PRICE_RANGE_VALUES.map((range) => {
              const facetCount = priceRangeFacets?.find((f) => f.value === range)?.count;
              const active = priceRange === range;
              return (
                <button
                  key={range}
                  type="button"
                  onClick={() => setPriceRange(active ? undefined : range)}
                  className="rounded-lg border px-2.5 py-1 text-sm font-medium"
                  style={active ? { backgroundColor: TEAL, borderColor: TEAL, color: 'white' } : { borderColor: 'var(--border)' }}
                >
                  {range}
                  {facetCount != null && <span className="ml-1 text-xs opacity-70">({facetCount})</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <Label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-text-secondary">
            <Checkbox checked={openNow} onCheckedChange={(checked) => setOpenNow(checked === true)} />
            Open now
          </Label>
          <Label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-text-secondary">
            <Checkbox checked={verifiedOnly} onCheckedChange={(checked) => setVerifiedOnly(checked === true)} />
            Verified businesses only
          </Label>
        </div>

        <div>
          <h2 className="mb-2 text-sm font-semibold text-foreground">Amenities</h2>
          <div className="flex flex-col gap-1.5">
            {AMENITY_VALUES.map((a) => {
              const facetCount = amenityFacets?.find((f) => f.value === a)?.count;
              return (
                <Label key={a} className="flex w-fit cursor-pointer items-center gap-2 text-sm text-text-secondary">
                  <Checkbox
                    checked={amenities.includes(a)}
                    onCheckedChange={(checked) => setAmenities((prev) => (checked === true ? [...prev, a] : prev.filter((x) => x !== a)))}
                  />
                  {AMENITY_LABELS[a]}
                  {facetCount != null && <span className="text-xs opacity-70">({facetCount})</span>}
                </Label>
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
                    onCheckedChange={(checked) => setSupplierTypes((prev) => (checked === true ? [...prev, type] : prev.filter((t) => t !== type)))}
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

      {/* Compare mode's own floating bar -- reuses the existing
          `comparison.compareBusinesses` (min 2/max 3) and its
          `/business-directory/compare?businesses=` route wholesale
          (Business Directory Phase 13.1) rather than a second comparison
          backend; this bar is purely a different *entry point* into
          that same feature -- select while browsing, instead of
          picking from a single business's own "Compare" dialog. */}
      {compareMode && compareIds.length > 0 && (
        <div className="fixed inset-x-4 bottom-4 z-20 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl border bg-card p-3 shadow-lg sm:inset-x-auto sm:right-6" style={{ borderColor: TEAL }}>
          <div className="flex items-center gap-1.5 text-sm text-foreground">
            <Layers className="size-4" style={{ color: TEAL }} />
            {compareIds.length} selected
          </div>
          <Button
            type="button"
            disabled={compareIds.length < 2}
            onClick={() => router.push(`/business-directory/compare?businesses=${compareIds.join(',')}`)}
            className="text-white hover:opacity-90"
            style={{ backgroundColor: TEAL }}
          >
            Compare ({compareIds.length})
          </Button>
        </div>
      )}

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
            <Button type="submit" disabled={saveSearch.isPending} className="text-white hover:opacity-90" style={{ backgroundColor: TEAL }}>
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
                  className="min-w-0 flex-1 truncate text-left text-sm font-medium text-foreground hover:opacity-80"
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
