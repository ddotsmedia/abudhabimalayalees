'use client';

import Link from 'next/link';
import { Share2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SocialLinksSection } from '@/components/profile/social-links-section';

type MyBusiness = { id: string; name: string };

// Registration Phase 6.4 task 3 — "/business-settings shows [a] social
// links section." Lists every business the caller owns (this schema has
// allowed more than one per owner since Phase 3.1), same shape as
// BusinessVideoManager (Phase 6.3) on the sibling /business-settings/media
// page.
export function BusinessSocialLinksManager() {
  const { data: myBusinesses, isLoading } = trpc.businesses.getMyBusinesses.useQuery();

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-32 rounded-lg" />
      </div>
    );
  }

  const businesses = (myBusinesses as MyBusiness[] | undefined) ?? [];

  if (businesses.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-8 text-center shadow-sm">
        <Share2 className="size-8 text-text-secondary" strokeWidth={1.5} />
        <p className="text-text-secondary">You don&apos;t have any registered businesses yet.</p>
        <Button render={<Link href="/business-register" />} className="bg-gold text-gold-foreground hover:bg-gold/85">
          Register a business
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {businesses.map((business) => (
        <div key={business.id} className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
          <h2 className="font-heading text-lg font-semibold text-foreground">{business.name}</h2>
          <SocialLinksSection target={{ type: 'business', businessId: business.id }} />
        </div>
      ))}
    </div>
  );
}
