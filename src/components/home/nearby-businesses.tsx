'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { BusinessCard } from '@/components/business-directory/business-card';
import { CardCarousel } from '@/components/directory/card-carousel';
import { Skeleton } from '@/components/ui/skeleton';
import { emirateToSlug } from '@/lib/emirate-slug';

// Business Directory Phase 10.1 task 5 -- homepage "Businesses in
// [Current City]" section, auto-populated from browser geolocation
// "if available." Client-side only, optional permission, and gated
// end-to-end so it never blocks page render and never shows a
// blocking permission-prompt-shaped placeholder -- the section is
// simply absent (renders null) at every stage until a real coordinate
// resolves all the way through to a real emirate with real
// businesses in it. This mirrors geo.ts's own established
// "configured: false, not an error" graceful-degrade contract for a
// missing GOOGLE_PLACES_API_KEY (see reverseGeocode there) -- an
// unconfigured key, a denied/unavailable permission, a coordinate
// Google can't place in a UAE emirate, or an emirate with zero
// published businesses are all treated the same way: nothing renders,
// no error, no fallback skeleton shown for a section that may never
// appear at all. This client-side geolocation path could not be
// exercised by any automated check in this project's own environment
// (no real browser GPS) -- see BLOCKERS.md #156 for exactly what was
// and wasn't verified.
export function NearbyBusinesses() {
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  // Only the async failure path (denied/errored) is real state -- "is
  // geolocation supported at all" is a synchronous browser capability
  // check with nothing to await, so it's derived directly below rather
  // than mirrored into state via an effect (this project's own
  // eslint-plugin-react-hooks config flags synchronous setState-in-effect
  // even for a legitimate "read a platform API once" case -- same
  // "derive it, don't setState it" fix i18n/context.tsx's own
  // LocaleProvider already uses).
  const [permissionDenied, setPermissionDenied] = useState(false);
  const geolocationUnsupported = typeof navigator === 'undefined' || !navigator.geolocation;

  useEffect(() => {
    if (geolocationUnsupported) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      () => setPermissionDenied(true),
      { maximumAge: 10 * 60 * 1000, timeout: 8000 }
    );
  }, [geolocationUnsupported]);

  const unavailable = geolocationUnsupported || permissionDenied;

  const reverseGeocode = trpc.geo.reverseGeocode.useQuery(coords ?? { latitude: 0, longitude: 0 }, { enabled: !!coords });

  const emirate = reverseGeocode.data?.emirate ?? undefined;
  const city = reverseGeocode.data?.city ?? null;

  const nearby = trpc.businesses.searchByLocation.useQuery({ emirate: emirate! }, { enabled: !!emirate });

  const nothingToShow =
    unavailable ||
    (reverseGeocode.isFetched && (!reverseGeocode.data?.configured || !emirate)) ||
    (nearby.isFetched && (!nearby.data || nearby.data.items.length === 0));

  if (nothingToShow || !emirate) return null;

  return (
    <section className="bg-muted/30 px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <h2 className="mb-6 flex items-center gap-2 font-heading text-2xl font-semibold text-foreground sm:text-3xl">
          <MapPin className="size-5 text-gold" />
          Businesses in {city ?? emirate}
        </h2>
        {!nearby.data ? (
          <CardCarousel>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-52 w-40 shrink-0 rounded-lg" />
            ))}
          </CardCarousel>
        ) : (
          <CardCarousel>
            {nearby.data.items.map((business) => (
              <BusinessCard key={business.id} business={business} />
            ))}
          </CardCarousel>
        )}
        <div className="mt-4 text-right">
          <Link href={`/business-directory?emirate=${emirateToSlug(emirate)}`} className="text-sm font-medium text-gold hover:underline">
            View all in {emirate} &rarr;
          </Link>
        </div>
      </div>
    </section>
  );
}
