'use client';

import { useState } from 'react';
import { Store } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BusinessCard, CATEGORY_LABELS, CATEGORY_VALUES } from '@/components/business-directory/business-card';
import type { UaeEmirate } from '@/server/db/schema/enums';

// SEO Phase 7.7 task 6 — the filterable business grid half of the new
// `/business-directory/emirates/[emirate]` landing pages. Same
// server-shell-plus-client-grid split as `CategoryProductsGrid`
// (Business Directory Phase 10.2), and reuses `businesses.list`'s own
// pre-existing `emirate` filter (Business Directory Phase 10.1) — no
// new list/pagination query needed, only the emirate is now fixed by
// the route rather than a `?emirate=` query param.
export function EmirateBusinessGrid({ emirate }: { emirate: UaeEmirate }) {
  const [category, setCategory] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(1);

  const { data, isLoading } = trpc.businesses.list.useQuery({
    emirate,
    category: category as (typeof CATEGORY_VALUES)[number] | undefined,
    page,
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-text-secondary">
          {data ? `${data.total} business${data.total === 1 ? '' : 'es'}` : 'Loading...'}
        </p>
        <Select
          value={category ?? 'all'}
          onValueChange={(v) => {
            if (!v) return;
            setCategory(v === 'all' ? undefined : v);
            setPage(1);
          }}
        >
          <SelectTrigger className="h-9 w-48 rounded-lg bg-card text-sm">
            <SelectValue />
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

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-56 rounded-lg" />
          <Skeleton className="h-56 rounded-lg" />
          <Skeleton className="h-56 rounded-lg" />
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <Store className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">
            No {category ? `${CATEGORY_LABELS[category] ?? category} ` : ''}businesses listed in {emirate} yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((business) => (
            <BusinessCard key={business.id} business={business} />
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
