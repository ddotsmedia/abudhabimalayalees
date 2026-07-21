'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Percent, Search, Store } from 'lucide-react';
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
import { BUSINESS_VERIFICATION_LEVEL_VALUES, SUPPLIER_TYPE_VALUES } from '@/server/db/schema/enums';
import { SUPPLIER_TYPE_ICONS, SUPPLIER_TYPE_LABELS } from '@/components/business-directory/supplier-type-badges';
import { BusinessDiscoverySections } from '@/components/business-directory/business-discovery-sections';

export function BusinessDirectoryBrowser() {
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
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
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
          <SelectTrigger className="h-11 w-full rounded-lg bg-card sm:w-56">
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
          <SelectTrigger className="h-10 w-full rounded-lg bg-card sm:w-56">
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
        </div>
      ) : (
        <>
          <div
            className={`grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 ${isFetching ? 'opacity-60' : ''}`}
          >
            {data.items.map((business) => (
              <BusinessCard key={business.id} business={business} />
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
