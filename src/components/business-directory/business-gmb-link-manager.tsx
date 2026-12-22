'use client';

import { useState } from 'react';
import { ExternalLink, MapPin } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

type MyBusiness = { id: string; name: string; gmbUrl: string | null };

// SEO Phase 7.7 task 3 — the plain, manual Google Maps/Business Profile
// link. Deliberately separate from `BusinessGmbIntegrationManager`
// above it on this page (SEO Phase 4.2's OAuth-based programmatic
// sync) — this needs zero Google account access, just the owner
// pasting their own real listing URL (e.g. shared from the Google Maps
// app's own "Share" button on their pin). Powers the public "View on
// Google Maps" button + QR on ContactCard.
function BusinessGmbLinkCard({ business }: { business: MyBusiness }) {
  const utils = trpc.useUtils();
  // No effect syncing `value` from `business.gmbUrl` on refetch --
  // this component is keyed by `business.id` only (see the list map
  // below), and the one mutation that ever changes `gmbUrl` is this
  // same card's own `update` call, whose optimistic local `value` is
  // already what gets saved -- there's no external source that could
  // change it out from under this input between mounts.
  const [value, setValue] = useState(business.gmbUrl ?? '');

  const update = trpc.businesses.updateMyBusiness.useMutation({
    onSuccess: () => utils.businesses.getMyBusinesses.invalidate(),
  });

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <h2 className="font-heading text-lg font-semibold text-foreground">{business.name}</h2>
      <p className="text-sm text-text-secondary">
        Paste your business&apos;s own Google Maps link (open your listing in Google Maps, tap Share, and copy the
        link). Shown on your public profile as a &quot;View on Google Maps&quot; button with a scannable QR code.
      </p>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`gmb-url-${business.id}`}>Google Maps link</Label>
        <Input
          id={`gmb-url-${business.id}`}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="https://maps.app.goo.gl/..."
        />
      </div>
      {update.error && <p className="text-sm text-error">{update.error.message}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          onClick={() => update.mutate({ id: business.id, gmbUrl: value.trim() })}
          disabled={update.isPending || value.trim() === (business.gmbUrl ?? '')}
          className="bg-gold text-gold-foreground hover:bg-gold/85"
        >
          {update.isPending ? 'Saving...' : 'Save'}
        </Button>
        {business.gmbUrl && (
          <a
            href={business.gmbUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm text-gold hover:underline"
          >
            <MapPin className="size-3.5" />
            Preview link
            <ExternalLink className="size-3" />
          </a>
        )}
      </div>
    </div>
  );
}

export function BusinessGmbLinkManager() {
  const { data: myBusinesses, isLoading } = trpc.businesses.getMyBusinesses.useQuery();

  if (isLoading) return <Skeleton className="h-48 rounded-lg" />;

  const list = (myBusinesses as MyBusiness[] | undefined) ?? [];
  if (list.length === 0) return null;

  return (
    <div className="flex flex-col gap-6">
      {list.map((business) => (
        <BusinessGmbLinkCard key={business.id} business={business} />
      ))}
    </div>
  );
}
