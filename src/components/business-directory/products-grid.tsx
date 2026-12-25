'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Package, Scale, Search } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { MOQ_UNIT_VALUES } from '@/server/db/schema/enums';
// Business Directory Phase 9.2 -- both moved to the plain (non-'use
// client') src/lib/product-format.ts, re-exported here so this file's
// own existing importers (BusinessProductsManager) keep working
// unchanged -- see that module's own header comment for why.
import { formatUnitPrice, MOQ_UNIT_PRICE_SUFFIX } from '@/lib/product-format';

type MoqUnit = (typeof MOQ_UNIT_VALUES)[number];

export { formatUnitPrice, MOQ_UNIT_PRICE_SUFFIX };

export type ProductRow = {
  id: string;
  businessId: string;
  businessName: string;
  name: string;
  sku: string | null;
  description: string | null;
  category: string | null;
  // Business Directory Phase 10.2 — the structured leaf assignment,
  // alongside the pre-existing free-text `category` above. Nullable —
  // most existing products (created before this phase) have no
  // structured category yet.
  categoryId: string | null;
  unitPrice: string;
  currency: string;
  minOrderQuantity: number;
  moqUnit: MoqUnit;
  leadTimeDays: number | null;
  productPhotos: string[];
};

// Business Directory Phase 13.1 -- `selected`/`onToggleSelect` are both
// optional and only rendered together (the checkbox overlay never
// appears unless a caller opts in). `industries/[slug]` and
// `CategoryProductsGrid` both render this same card without either prop
// -- same "additive, opt-in prop" convention as `businessId` itself
// already established two phases ago, so neither of those existing call
// sites needs to change.
export function ProductCard({
  product,
  businessId,
  selected,
  onToggleSelect,
}: {
  product: ProductRow;
  businessId?: string;
  selected?: boolean;
  onToggleSelect?: () => void;
}) {
  return (
    <div className={`relative flex flex-col overflow-hidden rounded-lg border bg-card shadow-sm ${selected ? 'border-gold ring-1 ring-gold' : 'border-border'}`}>
      {onToggleSelect && (
        <label className="absolute top-2 right-2 z-10 flex size-7 items-center justify-center rounded-full bg-card/90 shadow-sm">
          <Checkbox checked={!!selected} onCheckedChange={() => onToggleSelect()} aria-label={`Select ${product.name} to compare`} />
        </label>
      )}
      <div className="relative aspect-square bg-gold/10">
        {/* SEO Phase 5.2 task 2 -- "[Business Name] - [Service/Product
            Description]" alt format. */}
        {product.productPhotos[0] ? (
          <Image
            src={product.productPhotos[0]}
            alt={`${product.businessName} - ${product.name}`}
            fill
            sizes="(min-width: 1024px) 300px, 45vw"
            className="object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-gold">
            <Package className="size-10" strokeWidth={1.5} />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        {/* SEO Phase 5.1 -- product name is business-owner-submitted content,
            same "card grid = sibling h2 entries" treatment as the four other
            card types (a real page h1 already sits above this grid). */}
        <h2 className="font-heading text-base font-semibold text-foreground">{product.name}</h2>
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
  const router = useRouter();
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
  // Business Directory Phase 13.1 task 3 -- same "Compare Selected"
  // checkboxes + sticky bar UX as MyQuoteRequestsView's own quote
  // comparison (my-quote-requests-view.tsx), capped at 3 (this router's
  // own `compareProducts` max) rather than 2 like that quote-comparison
  // dialog -- product comparison's own brief explicitly says "2-3
  // products." Navigates to a real page (`/products/compare?products=`)
  // rather than opening a dialog in place, since product comparison is
  // this app's first top-level `/products` route and deserves its own
  // shareable URL, unlike the quote dialog which never needed one.
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);

  const toggleProduct = (id: string) => {
    setSelectedProductIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      return prev.length >= 3 ? prev : [...prev, id];
    });
  };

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
    <div className={`flex flex-col gap-6 ${selectedProductIds.length >= 2 ? 'pb-20' : ''}`}>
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
            <ProductCard
              key={p.id}
              product={p}
              businessId={businessId}
              selected={selectedProductIds.includes(p.id)}
              onToggleSelect={() => toggleProduct(p.id)}
            />
          ))}
        </div>
      )}

      {selectedProductIds.length >= 2 && (
        <div className="fixed inset-x-0 bottom-(--bottom-bar) z-40 flex justify-center border-t border-border bg-card p-3 shadow-lg">
          <Button
            onClick={() => router.push(`/products/compare?products=${selectedProductIds.join(',')}`)}
            className="bg-gold text-gold-foreground hover:bg-gold/85"
          >
            <Scale className="size-4" />
            Compare Selected ({selectedProductIds.length})
          </Button>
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
