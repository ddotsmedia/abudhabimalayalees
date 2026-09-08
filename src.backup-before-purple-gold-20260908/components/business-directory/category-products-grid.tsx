'use client';

import { useEffect, useState } from 'react';
import { Package, Search } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ProductCard, type ProductRow } from '@/components/business-directory/products-grid';

// Business Directory Phase 10.2 task 4 — the product listing half of
// `/categories/[slug]`. Same structure as `ProductsGrid`
// (Business Directory Phase 9.1/9.2), scoped by `categoryIds` (the
// resolved category plus every descendant, from
// `categories.getCategoryPage`) instead of a single `businessId` —
// products here span every business, so `ProductCard` is rendered
// *without* a `businessId` prop, which makes it show each card's own
// `businessName` (the exact same conditional that component's own
// site-wide search results already rely on).
export function CategoryProductsGrid({ categoryIds }: { categoryIds: string[] }) {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc'>('newest');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  const { data, isLoading } = trpc.businesses.getProducts.useQuery({
    categoryIds,
    page,
    search: search.trim() || undefined,
    sortBy,
  });

  const rows = (data?.items as ProductRow[] | undefined) ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-secondary" />
          <Input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search products in this category..." className="pl-9" />
        </div>
        <Select value={sortBy} onValueChange={(v) => v && setSortBy(v as typeof sortBy)}>
          <SelectTrigger className="h-10 w-full rounded-lg bg-card text-sm sm:w-56">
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
          <p className="text-text-secondary">No products in this category yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((p) => (
            <ProductCard key={p.id} product={p} />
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
