'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Package, Search } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { MOQ_UNIT_VALUES } from '@/server/db/schema/enums';

type MoqUnit = (typeof MOQ_UNIT_VALUES)[number];

// Business Directory Phase 9.1 — display label for "price per unit"
// (task's own worked example, "AED 50/kg"). Distinct from the raw enum
// value used for the MOQ figure itself ("100 kg" reads fine with the
// plural-ish enum value directly; "AED 50/kg" needs the same word, but
// "AED 10/pieces" would read oddly, hence a singular map for the price
// line only).
export const MOQ_UNIT_PRICE_SUFFIX: Record<MoqUnit, string> = {
  pieces: 'piece',
  kg: 'kg',
  liters: 'liter',
  meters: 'meter',
  boxes: 'box',
  pallets: 'pallet',
  tons: 'ton',
};

export function formatUnitPrice(unitPrice: string, currency: string, moqUnit: MoqUnit) {
  return `${currency} ${Number(unitPrice).toLocaleString()}/${MOQ_UNIT_PRICE_SUFFIX[moqUnit]}`;
}

export type ProductRow = {
  id: string;
  businessId: string;
  businessName: string;
  name: string;
  sku: string | null;
  description: string | null;
  category: string | null;
  unitPrice: string;
  currency: string;
  minOrderQuantity: number;
  moqUnit: MoqUnit;
  leadTimeDays: number | null;
  productPhotos: string[];
};

export function ProductCard({ product, businessId }: { product: ProductRow; businessId?: string }) {
  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-sm">
      <div className="relative aspect-square bg-gold/10">
        {product.productPhotos[0] ? (
          <Image src={product.productPhotos[0]} alt={product.name} fill sizes="(min-width: 1024px) 300px, 45vw" className="object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center text-gold">
            <Package className="size-10" strokeWidth={1.5} />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <p className="font-heading text-base font-semibold text-foreground">{product.name}</p>
        {!businessId && <p className="text-xs text-text-secondary">{product.businessName}</p>}
        {product.category && <p className="text-xs text-text-secondary">{product.category}</p>}
        {product.description && <p className="mt-1 line-clamp-2 text-sm text-text-secondary">{product.description}</p>}
        <p className="mt-2 text-sm font-semibold text-gold">{formatUnitPrice(product.unitPrice, product.currency, product.moqUnit)}</p>
        <p className="text-xs text-text-secondary">
          MOQ: {product.minOrderQuantity.toLocaleString()} {product.moqUnit}
        </p>
        {product.leadTimeDays != null && (
          <p className="text-xs text-text-secondary">
            Lead time: {product.leadTimeDays} day{product.leadTimeDays === 1 ? '' : 's'}
          </p>
        )}
      </div>
    </div>
  );
}

// Task 3's "/business-directory/[id]/products page (grid of product
// cards with photo, name, price/unit, MOQ, lead time)" + task 5's
// price/MOQ/lead-time range filters + task 2's "searchable" — all three
// live in one client component (same "server-side filter/sort via
// query params, no client-side re-filtering of an already-fetched
// array" pattern as CertificationsGrid), scoped to a single business's
// catalog via `businessId` (see businesses.getProducts's own comment on
// why that param is optional server-side — this page always passes it).
export function ProductsGrid({ businessId }: { businessId: string }) {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [minPriceInput, setMinPriceInput] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPriceInput, setMaxPriceInput] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minMoqInput, setMinMoqInput] = useState('');
  const [minMoq, setMinMoq] = useState('');
  const [maxMoqInput, setMaxMoqInput] = useState('');
  const [maxMoq, setMaxMoq] = useState('');
  const [minLeadInput, setMinLeadInput] = useState('');
  const [minLead, setMinLead] = useState('');
  const [maxLeadInput, setMaxLeadInput] = useState('');
  const [maxLead, setMaxLead] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc'>('newest');
  const [page, setPage] = useState(1);

  // Same 300ms debounce as business-directory-browser.tsx's own
  // serviceName/minPrice/maxPrice filters.
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput);
      setMinPrice(minPriceInput);
      setMaxPrice(maxPriceInput);
      setMinMoq(minMoqInput);
      setMaxMoq(maxMoqInput);
      setMinLead(minLeadInput);
      setMaxLead(maxLeadInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput, minPriceInput, maxPriceInput, minMoqInput, maxMoqInput, minLeadInput, maxLeadInput]);

  const { data, isLoading } = trpc.businesses.getProducts.useQuery({
    businessId,
    page,
    search: search.trim() || undefined,
    minPrice: minPrice ? Number(minPrice) : undefined,
    maxPrice: maxPrice ? Number(maxPrice) : undefined,
    minMoq: minMoq ? Number(minMoq) : undefined,
    maxMoq: maxMoq ? Number(maxMoq) : undefined,
    minLeadTimeDays: minLead ? Number(minLead) : undefined,
    maxLeadTimeDays: maxLead ? Number(maxLead) : undefined,
    sortBy,
  });

  const rows = (data?.items as ProductRow[] | undefined) ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-secondary" />
          <Input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search products..." className="pl-9" />
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          <Input type="number" min={0} inputMode="decimal" placeholder="Min price" value={minPriceInput} onChange={(e) => setMinPriceInput(e.target.value)} />
          <Input type="number" min={0} inputMode="decimal" placeholder="Max price" value={maxPriceInput} onChange={(e) => setMaxPriceInput(e.target.value)} />
          <Input type="number" min={0} inputMode="numeric" placeholder="Min MOQ" value={minMoqInput} onChange={(e) => setMinMoqInput(e.target.value)} />
          <Input type="number" min={0} inputMode="numeric" placeholder="Max MOQ" value={maxMoqInput} onChange={(e) => setMaxMoqInput(e.target.value)} />
          <Input type="number" min={0} inputMode="numeric" placeholder="Min lead (days)" value={minLeadInput} onChange={(e) => setMinLeadInput(e.target.value)} />
          <Input type="number" min={0} inputMode="numeric" placeholder="Max lead (days)" value={maxLeadInput} onChange={(e) => setMaxLeadInput(e.target.value)} />
        </div>
        <Select value={sortBy} onValueChange={(v) => v && setSortBy(v as typeof sortBy)}>
          <SelectTrigger className="h-9 w-full rounded-lg bg-background text-sm sm:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Sort: Newest</SelectItem>
            <SelectItem value="price_asc">Sort: Price (Low to High)</SelectItem>
            <SelectItem value="price_desc">Sort: Price (High to Low)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-64 rounded-lg" />
          <Skeleton className="h-64 rounded-lg" />
          <Skeleton className="h-64 rounded-lg" />
        </div>
      ) : rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <Package className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No products match your filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((p) => (
            <ProductCard key={p.id} product={p} businessId={businessId} />
          ))}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <p className="text-xs text-text-secondary">
            Page {data.page} of {data.totalPages}
          </p>
          <Button variant="outline" size="sm" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
