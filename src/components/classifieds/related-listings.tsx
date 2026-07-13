'use client';

import { trpc } from '@/lib/trpc/client';
import { Skeleton } from '@/components/ui/skeleton';
import { ClassifiedCard } from '@/components/classifieds/classified-card';

// Renders nothing (not an empty-state message) when there are no
// similar listings — same "just disappear" pattern as
// TrendingClassifieds, appropriate for a sidebar module that isn't the
// page's main content.
export function RelatedListings({ listingId }: { listingId: string }) {
  const { data, isLoading } = trpc.classifieds.getRelated.useQuery({ listingId });

  if (!isLoading && (!data || data.length === 0)) return null;

  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-heading text-lg font-semibold text-foreground">Similar Listings</h2>
      {isLoading ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-lg" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
          {data!.map((item) => (
            <ClassifiedCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
