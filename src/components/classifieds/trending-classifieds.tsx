'use client';

import { TrendingUp } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Skeleton } from '@/components/ui/skeleton';
import { ClassifiedCard } from '@/components/classifieds/classified-card';

// Grid, not a carousel — the brief offered either; a plain grid needs no
// extra carousel dependency/JS and lays out the same way ClassifiedCard
// already does everywhere else on this board, mobile-first (2 columns
// down to phone width, same breakpoints as the main browse grid). See
// BLOCKERS.md.
export function TrendingClassifieds() {
  const { data, isLoading } = trpc.classifieds.getTrendingListings.useQuery({ page: 1 });

  if (!isLoading && (!data || data.items.length === 0)) return null;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
      <h2 className="mb-4 flex items-center gap-2 font-heading text-xl font-semibold text-foreground">
        <TrendingUp className="size-5 text-gold" />
        Trending Listings
      </h2>
      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-56 rounded-lg" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
          {data!.items.map((item) => (
            <ClassifiedCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
