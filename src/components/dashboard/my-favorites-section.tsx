'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Heart, Store } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ClassifiedCard } from '@/components/classifieds/classified-card';
import { BusinessCard } from '@/components/business-directory/business-card';

function SavedClassifieds() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = trpc.classifieds.getFavorites.useQuery({ page });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-56 rounded-lg" />
        ))}
      </div>
    );
  }

  if (!data || data.items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <Heart className="size-10 text-text-secondary" strokeWidth={1.5} />
        <p className="text-text-secondary">You haven&apos;t favorited any listings yet.</p>
        <Button render={<Link href="/classifieds" />} className="bg-gold text-gold-foreground hover:bg-gold/85">
          Browse classifieds
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {data.items.map((item) => (
          <ClassifiedCard key={item.id} item={item} />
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
  );
}

// Advanced Business Directory Listing Page -- task's own "Saved
// businesses" list, placed as a second section on this same dashboard
// tab rather than a new page (this tab is already this app's one real
// "My Favorites" home -- see Classifieds Phase 2's own precedent right
// above). Reuses the plain gold-styled `BusinessCard` (not the new
// teal-scoped `AdvancedBusinessCard`) -- teal is deliberately scoped to
// the `/business-directory/search` page alone, per this session's own
// resolved AskUserQuestion; the dashboard keeps the app's real brand.
// `getMyFavorites` is unpaginated (a visitor's own saved-business count
// is realistically small, same assumption `getMyBusinesses` already
// makes for a single owner's own listings).
function SavedBusinesses() {
  const { data, isLoading } = trpc.businesses.getMyFavorites.useQuery();

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-56 rounded-lg" />
        ))}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <Store className="size-10 text-text-secondary" strokeWidth={1.5} />
        <p className="text-text-secondary">You haven&apos;t saved any businesses yet.</p>
        <Button render={<Link href="/business-directory/search" />} className="bg-gold text-gold-foreground hover:bg-gold/85">
          Browse the business directory
        </Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {data.map((business) => (
        <BusinessCard key={business.id} business={business} />
      ))}
    </div>
  );
}

export function MyFavoritesSection() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h2 className="mb-3 font-heading text-lg font-semibold text-foreground">Saved Classifieds</h2>
        <SavedClassifieds />
      </div>
      <div>
        <h2 className="mb-3 font-heading text-lg font-semibold text-foreground">Saved Businesses</h2>
        <SavedBusinesses />
      </div>
    </div>
  );
}
