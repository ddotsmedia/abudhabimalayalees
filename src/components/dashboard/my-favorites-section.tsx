'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ClassifiedCard } from '@/components/classifieds/classified-card';

export function MyFavoritesSection() {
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
        <Button render={<Link href="/classifieds" />} className="bg-gold text-foreground hover:bg-gold/85">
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
