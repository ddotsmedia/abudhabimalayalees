'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { MapPin, Percent, Search, Store } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { BusinessCard, CATEGORY_LABELS, CATEGORY_VALUES } from '@/components/business-directory/business-card';
import { BUSINESS_VERIFICATION_LEVEL_VALUES, SUPPLIER_TYPE_VALUES, UAE_EMIRATE_VALUES, type UaeEmirate } from '@/server/db/schema/enums';
import { SUPPLIER_TYPE_ICONS, SUPPLIER_TYPE_LABELS } from '@/components/business-directory/supplier-type-badges';
import { BusinessDiscoverySections } from '@/components/business-directory/business-discovery-sections';
import { emirateToSlug, slugToEmirate, slugify } from '@/lib/emirate-slug';

export function BusinessDirectoryBrowser() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get('category');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string | undefined>(
    initialCategory && (CATEGORY_VALUES as readonly string[]).includes(initialCategory)
      ? initialCategory
      : undefined
  );
  const [page, setPage] = useState(1);
  // Business Directory Phase 1.3 task 4 — "sort/filter by Top Rated,
  // optional." A plain checkbox, not a sort mode (see businesses.list's
  // own comment on why there's no numeric rating to sort by).
  const [topRatedOnly, setTopRatedOnly] = useState(false);
  // Business Directory Phase 8.1 task 4 — "filters by verification
  // level (Premium / Advanced / Basic)." A select rather than three
  // checkboxes: `businesses.list`'s own `minVerificationLevel` is a
  // single minimum threshold, not a multi-select of separate tiers, so
  // the UI control matches the one value the API actually accepts.
  const [minVerificationLevel, setMinVerificationLevel] = useState<string | undefined>(undefined);
  // Business Directory Phase 8.2 task 3 — "search/filter by supplier
  // type." A checkbox group (not a Select like minVerificationLevel
  // above) since `businesses.list`'s own `supplierTypes` filter accepts
  // an array (any-of match), not a single value.
  const [supplierTypes, setSupplierTypes] = useState<string[]>([]);
  // Business Directory Phase 9.3 task 4 — "Bulk order specialists"
  // filter, a plain checkbox matching `topRatedOnly`'s own presentation
  // (a single optional boolean, not a multi-select).
  const [bulkOrderOnly, setBulkOrderOnly] = useState(false);
  // Business Directory Phase 2.1 task 4 — "search/filter by service
  // name, category, price range." Debounced the same way as the main
  // search box below.
  const [serviceNameInput, setServiceNameInput] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [serviceCategoryInput, setServiceCategoryInput] = useState('');
  const [serviceCategory, setServiceCategory] = useState('');
  const [minPriceInput, setMinPriceInput] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPriceInput, setMaxPriceInput] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  // Business Directory Phase 10.1 — emirate/city location filter, the
  // first filter in this app with genuine two-way URL sync (task 4).
  // Initial state is read from `?emirate=`/`?city=` on mount, same as
  // `category` above; unlike `category`, every change from here on
  // also writes back to the URL (the effect below), so a click-driven
  // filter change produces a shareable link, not just a load-time
  // default. `city` can't be resolved from its URL slug until
  // `getAreasByEmirate`'s own live area list has loaded (there's no
  // fixed city list to reverse a slug against ahead of time — `area`
  // is free text) — `pendingCitySlug` holds the raw slug until that
  // happens, then is cleared. See BLOCKERS.md #156.
  const initialEmirateSlug = searchParams.get('emirate');
  const initialCitySlug = searchParams.get('city');
  const [emirate, setEmirate] = useState<UaeEmirate | undefined>(slugToEmirate(initialEmirateSlug));
  // `undefined` = no explicit user choice yet (fall back to the URL's
  // own `?city=` slug, resolved against the live area list once it
  // loads); `null` = the user explicitly cleared it (or switched
  // emirate, which always clears the sub-filter). Deriving `city` below
  // from this plus the async area list avoids a setState-from-effect
  // for the "apply the URL's city once real data arrives" case -- same
  // "derive it, don't setState it" fix i18n/context.tsx's own
  // LocaleProvider already uses (this project's eslint-plugin-react-hooks
  // config flags synchronous setState-in-effect even for that
  // legitimate case).
  const [cityOverride, setCityOverride] = useState<string | null | undefined>(undefined);

  // Debounce the search box — same UX as /directory.
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  useEffect(() => {
    const id = setTimeout(() => {
      setServiceName(serviceNameInput);
      setServiceCategory(serviceCategoryInput);
      setMinPrice(minPriceInput);
      setMaxPrice(maxPriceInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [serviceNameInput, serviceCategoryInput, minPriceInput, maxPriceInput]);

  const emirateCounts = trpc.analytics.getBusinessesByEmirate.useQuery();
  const areaOptions = trpc.businesses.getAreasByEmirate.useQuery({ emirate: emirate! }, { enabled: !!emirate });

  // Resolves a `?city=` slug from the URL once the real area list for
  // the selected emirate has loaded — matches by slugifying each real
  // area and comparing, same slug format `emirateToSlug` uses. A plain
  // derived value, not effect + setState (see `cityOverride`'s own
  // comment above).
  const resolvedCityFromUrl = initialCitySlug ? areaOptions.data?.find((a) => slugify(a) === initialCitySlug) : undefined;
  const city = cityOverride !== undefined ? (cityOverride ?? undefined) : resolvedCityFromUrl;

  // Two-way URL sync (task 4) — every emirate/city change replaces the
  // URL's own `emirate`/`city` params (via `router.replace`, no new
  // history entry per click) without disturbing any other param already
  // present (e.g. `category`, which stays read-once-on-mount per this
  // component's own existing convention — see BLOCKERS.md #156 for why
  // only emirate/city get this treatment in this phase).
  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (emirate) params.set('emirate', emirateToSlug(emirate));
    else params.delete('emirate');
    if (city) params.set('city', slugify(city));
    else params.delete('city');
    // Audit F03 — category is synced too, so a cleared/“All” selection
    // is removed from the URL and refresh/share match the visible control.
    if (category) params.set('category', category);
    else params.delete('category');
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deliberately keyed on emirate/city/category only, not searchParams/router/pathname's own identity, to avoid a replace-triggered re-run loop
  }, [emirate, city, category]);

  const { data, isLoading, isFetching } = trpc.businesses.list.useQuery({
    page,
    search: search || undefined,
    category: category as (typeof CATEGORY_VALUES)[number] | undefined,
    topRatedOnly: topRatedOnly || undefined,
    serviceName: serviceName || undefined,
    serviceCategory: serviceCategory || undefined,
    minPrice: minPrice ? Number(minPrice) : undefined,
    maxPrice: maxPrice ? Number(maxPrice) : undefined,
    minVerificationLevel: minVerificationLevel as (typeof BUSINESS_VERIFICATION_LEVEL_VALUES)[number] | undefined,
    supplierTypes: supplierTypes.length > 0 ? (supplierTypes as (typeof SUPPLIER_TYPE_VALUES)[number][]) : undefined,
    bulkOrderOnly: bulkOrderOnly || undefined,
    emirate,
    city,
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      {/* Business Directory Phase 10.1 task 3 — emirate selector, top
          of page as the brief specifies. A single-select button row
          (not a checkbox group like supplier types below) — a business
          has exactly one `emirate`, so "filters to that emirate only"
          is naturally an exclusive choice, with an "All Emirates"
          option to clear it. Each button shows its real published-
          business count from `analytics.getBusinessesByEmirate`. */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1 text-sm font-medium text-text-secondary">
          <MapPin className="size-4" strokeWidth={1.75} />
          Emirate:
        </span>
        <Button
          type="button"
          size="sm"
          variant={!emirate ? 'default' : 'outline'}
          onClick={() => {
            setEmirate(undefined);
            setCityOverride(null);
            setPage(1);
          }}
        >
          All Emirates
        </Button>
        {UAE_EMIRATE_VALUES.map((e) => {
          const count = emirateCounts.data?.find((row) => row.emirate === e)?.count;
          return (
            <Button
              key={e}
              type="button"
              size="sm"
              variant={emirate === e ? 'default' : 'outline'}
              onClick={() => {
                setEmirate(e);
                setCityOverride(null);
                setPage(1);
              }}
            >
              {e}
              {count != null && <span className="ml-1 text-xs opacity-70">({count})</span>}
            </Button>
          );
        })}
      </div>

      {/* Task 3 — "city-level sub-filters if available." Only rendered
          once the selected emirate actually has more than one distinct
          `area` value among its published businesses — a single-option
          (or empty) sub-filter would just be dead UI. */}
      {emirate && (areaOptions.data?.length ?? 0) > 1 && (
        <div className="mb-6">
          <Select
            value={city ?? 'all'}
            onValueChange={(value) => {
              setCityOverride(!value || value === 'all' ? null : value);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Area" className="h-10 w-full rounded-lg bg-card sm:w-64">
              <SelectValue placeholder={`All areas in ${emirate}`} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{`All areas in ${emirate}`}</SelectItem>
              {areaOptions.data!.map((a) => (
                <SelectItem key={a} value={a}>
                  {a}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="mb-8 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-secondary" />
          <Input
            type="search"
            placeholder="Search businesses, services, areas..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="h-11 rounded-lg bg-card pl-9 text-sm"
          />
        </div>
        <Select
          value={category ?? 'all'}
          onValueChange={(value) => {
            setCategory(!value || value === 'all' ? undefined : value);
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Category" className="h-11 w-full rounded-lg bg-card sm:w-56">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {CATEGORY_VALUES.map((c) => (
              <SelectItem key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-4">
        <Label className="w-fit cursor-pointer text-text-secondary">
          <Checkbox
            checked={topRatedOnly}
            onCheckedChange={(c) => {
              setTopRatedOnly(c === true);
              setPage(1);
            }}
          />
          Top Rated only ⭐
        </Label>

        <Label className="w-fit cursor-pointer text-text-secondary">
          <Checkbox
            checked={bulkOrderOnly}
            onCheckedChange={(c) => {
              setBulkOrderOnly(c === true);
              setPage(1);
            }}
          />
          <Percent className="mr-0.5 inline size-3.5" strokeWidth={2} />
          Bulk order specialists
        </Label>

        <Select
          value={minVerificationLevel ?? 'all'}
          onValueChange={(value) => {
            setMinVerificationLevel(!value || value === 'all' ? undefined : value);
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Verification level" className="h-10 w-full rounded-lg bg-card sm:w-56">
            <SelectValue placeholder="Any verification level" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any verification level</SelectItem>
            <SelectItem value="premium">Premium only</SelectItem>
            <SelectItem value="advanced">Advanced & up</SelectItem>
            <SelectItem value="basic">Basic & up</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Business Directory Phase 8.2 task 3 — supplier type filter,
          a checkbox group (any-of match, see the supplierTypes state
          above) rather than a Select since more than one type can be
          picked at once. */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        {SUPPLIER_TYPE_VALUES.map((type) => {
          const Icon = SUPPLIER_TYPE_ICONS[type];
          const checked = supplierTypes.includes(type);
          return (
            <Label key={type} className="flex w-fit cursor-pointer items-center gap-1.5 text-text-secondary">
              <Checkbox
                checked={checked}
                onCheckedChange={(c) => {
                  setSupplierTypes((prev) => (c === true ? [...prev, type] : prev.filter((t) => t !== type)));
                  setPage(1);
                }}
              />
              <Icon className="size-3.5" strokeWidth={1.75} />
              {SUPPLIER_TYPE_LABELS[type]}
            </Label>
          );
        })}
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Input
          placeholder="Service name..."
          value={serviceNameInput}
          onChange={(e) => setServiceNameInput(e.target.value)}
          className="h-10 rounded-lg bg-card text-sm"
        />
        <Input
          placeholder="Service category..."
          value={serviceCategoryInput}
          onChange={(e) => setServiceCategoryInput(e.target.value)}
          className="h-10 rounded-lg bg-card text-sm"
        />
        <Input
          type="number"
          min={0}
          placeholder="Min price"
          value={minPriceInput}
          onChange={(e) => setMinPriceInput(e.target.value)}
          className="h-10 rounded-lg bg-card text-sm"
        />
        <Input
          type="number"
          min={0}
          placeholder="Max price"
          value={maxPriceInput}
          onChange={(e) => setMaxPriceInput(e.target.value)}
          className="h-10 rounded-lg bg-card text-sm"
        />
      </div>

      <div className="mb-10">
        <BusinessDiscoverySections />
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
          <p className="max-w-sm text-sm text-text-secondary">Try a shorter search, or clear the filters to see every listing.</p>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              // Audit empty-state fix — clears every filter this view owns.
              setSearchInput('');
              setSearch('');
              setEmirate(undefined);
              setCategory(undefined);
              setCityOverride(null);
              setPage(1);
            }}
          >
            Clear filters
          </Button>
        </div>
      ) : (
        <>
          <div
            className={`grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 ${isFetching ? 'opacity-60' : ''}`}
          >
            {data.items.map((business, index) => (
              <BusinessCard key={business.id} business={business} index={index} />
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
