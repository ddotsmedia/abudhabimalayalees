'use client';

import { trpc } from '@/lib/trpc/client';
import { BusinessPhotos } from '@/components/business-directory/business-photos';

export function MyBusinessPhotos() {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.businesses.getMyBusinesses.useQuery();
  if (isLoading) return <p className="text-sm text-text-secondary">Loading…</p>;
  if (!data?.length) return <p className="text-sm text-text-secondary">Register a business first, then add its photos here.</p>;
  return (
    <>
      {data.map((b) => (
        <div key={b.id} className="rounded-xl border border-border bg-card p-4">
          <h3 className="mb-3 font-semibold text-foreground">{b.name}</h3>
          <BusinessPhotos business={b} onChange={() => void utils.businesses.getMyBusinesses.invalidate()} />
        </div>
      ))}
    </>
  );
}
