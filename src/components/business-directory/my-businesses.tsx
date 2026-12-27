'use client';

import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';

// The member's own listings, so they can see whether each one is approved yet.
export function MyBusinesses() {
  const { data } = trpc.businesses.getMyBusinesses.useQuery();
  if (!data?.length) return null;
  return (
    <section aria-labelledby="my-businesses" className="rounded-xl border border-border p-4 sm:p-6">
      <h2 id="my-businesses" className="font-heading text-lg font-semibold">My businesses</h2>
      <ul className="mt-2 divide-y divide-border">
        {data.map((b) => {
          const published = b.status === 'published';
          const status = published ? 'Published' : b.verificationStatus === 'rejected' ? 'Not approved' : 'Waiting for approval';
          return (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>
                <span className="block font-medium">{b.name}</span>
                <span className="text-sm text-text-secondary">{status}</span>
              </span>
              <span className="flex gap-4 text-sm">
                {published && <Link href={`/business-directory/${b.id}`} className="inline-flex min-h-11 items-center underline">View</Link>}
                <Link href="/business-settings" className="inline-flex min-h-11 items-center underline">Edit</Link>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
