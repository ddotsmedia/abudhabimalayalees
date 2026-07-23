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
// "if available." Client-side only, optional permission -- an
// unconfigured key, a denied/unavailable permission, a coordinate
// Google can't place in a UAE emirate, or an emirate with zero
// published businesses are all treated the same way: nothing renders,
// no error. This mirrors geo.ts's own established "configured: false,
// not an error" graceful-degrade contract for a missing
// GOOGLE_PLACES_API_KEY (see reverseGeocode there).
//
// SEO Phase 6.1 task 3 -- the original design (rendering null at every
// stage until a real emirate resolved, see BLOCKERS.md #156) inserted
// this whole section ABOVE already-rendered content
// (`PopularCategories`/`FeaturedListings`) with zero reserved space the
// instant geolocation resolved -- a real, high-severity CLS risk if a
// visitor started reading before the (up to 8s-bounded, per
// `getCurrentPosition`'s own `timeout` below) resolution finished. Now
// reserves a skeleton-shaped placeholder for that bounded "still
// resolving" window instead of nothing -- bounded, not indefinite,
// which is what the original design was actually trying to avoid (an
// unbounded dead-space wait for an ignored permission prompt). Once
// resolution finishes, this either swaps to real content (same
// footprint) or collapses to null (a genuine, but now single, early,
// bounded shift, not an arbitrary mid-read one) -- see BLOCKERS.md
// #201. This client-side geolocation path could not be exercised by
// any automated check in this project's own environment (no real
// browser GPS) -- see BLOCKERS.md #156 for exactly what was and wasn't
// verified.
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

  if (unavailable) return null;

  const emirateUnusable = reverseGeocode.isFetched && (!reverseGeocode.data?.configured || !emirate);
  if (emirateUnusable) return null;

  const noBusinessesFound = !!emirate && nearby.isFetched && (!nearby.data || nearby.data.items.length === 0);
  if (noBusinessesFound) return null;

  // Bounded by getCurrentPosition's own 8000ms timeout above (plus the
  // two tRPC round trips) -- never an indefinite wait.
  const isResolving = !coords || (!!coords && !reverseGeocode.isFetched) || (!!emirate && !nearby.isFetched);

  return (
    <section className="bg-muted/30 px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <h2 className="mb-6 flex items-center gap-2 font-heading text-2xl font-semibold text-foreground sm:text-3xl">
          <MapPin className="size-5 text-gold" />
          {isResolving ? 'Nearby Businesses' : `Businesses in ${city ?? emirate}`}
        </h2>
        {isResolving || !nearby.data ? (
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
        {!isResolving && emirate && (
          <div className="mt-4 text-right">
            <Link href={`/business-directory?emirate=${emirateToSlug(emirate)}`} className="text-sm font-medium text-gold hover:underline">
              View all in {emirate} &rarr;
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
