'use client';

import { Sparkles, TrendingUp } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { trpc } from '@/lib/trpc/client';
import { Skeleton } from '@/components/ui/skeleton';
import { BusinessCard } from '@/components/business-directory/business-card';
import { CardCarousel } from '@/components/directory/card-carousel';

// Both `discovery.getRecommendations` (member-or-business union input) and
// `discovery.getPopularProfiles` (`type: 'members' | 'businesses'`) return
// a member-shaped or business-shaped row depending on which literal input
// variant is passed — TS infers the procedure's output as the union of
// both regardless, since it can't narrow a shared return type from a
// caller's literal argument. Every call in this file passes a
// business-shaped input, so these casts just tell TS what's already true
// at runtime (see directory-discovery-sections.tsx's identical note for
// the member-side equivalent).
type BusinessDiscoveryCard = {
  id: string;
  name: string;
  logoUrl: string | null;
  category: string;
  area: string | null;
  isFeatured: boolean;
};

// Registration Phase 7.4 tasks 3/4 — business-side sibling of
// DirectoryDiscoverySections. "Recommended for you" uses the viewer's
// *first owned business* as the reference profile (business-to-business
// similarity) — businesses have no skills/interests of their own to base
// a "for you" recommendation on directly, so a business owner sees
// businesses like the one(s) they run; anyone else (or a signed-in
// member who owns none) falls back to popular businesses. "Trending in
// your area" reuses the *member* profile's `uaeArea`, not a business's
// own `area` — "your area" is a personal preference, the same signal
// the member-side section already uses, not a second, business-specific
// concept. See BLOCKERS.md.
export function BusinessDiscoverySections() {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const signedIn = !sessionPending && !!session?.user;

  const { data: ownProfile } = trpc.members.getOwnProfile.useQuery(undefined, { enabled: signedIn });
  const { data: myBusinesses } = trpc.businesses.getMyBusinesses.useQuery(undefined, { enabled: signedIn });
  const referenceBusinessId = myBusinesses?.[0]?.id;

  const recommended = trpc.discovery.getRecommendations.useQuery(
    { businessId: referenceBusinessId ?? '' },
    { enabled: !!referenceBusinessId }
  );
  const hasRecommendations = (recommended.data?.length ?? 0) > 0;

  const popular = trpc.discovery.getPopularProfiles.useQuery(
    { type: 'businesses', limit: 6 },
    { enabled: !referenceBusinessId || (recommended.isFetched && !hasRecommendations) }
  );

  const areaTrending = trpc.discovery.getPopularProfiles.useQuery(
    { type: 'businesses', area: ownProfile?.uaeArea ?? undefined, limit: 6 },
    { enabled: !!ownProfile?.uaeArea }
  );

  const showRecommended = !!referenceBusinessId && hasRecommendations;
  const recommendedItems = (showRecommended ? recommended.data! : (popular.data ?? [])) as BusinessDiscoveryCard[];
  const areaTrendingItems = (areaTrending.data ?? []) as BusinessDiscoveryCard[];
  const recommendedLoading = referenceBusinessId ? recommended.isLoading || !recommended.isFetched : popular.isLoading;
  const recommendedTitle = showRecommended ? 'Recommended for you' : 'Popular businesses';

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pb-4 sm:px-6">
      <section>
        <h2 className="mb-3 flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
          <Sparkles className="size-4.5 text-gold" />
          {recommendedTitle}
        </h2>
        {recommendedLoading ? (
          <CardCarousel>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-52 w-40 shrink-0 rounded-lg" />
            ))}
          </CardCarousel>
        ) : recommendedItems.length === 0 ? (
          <p className="text-sm text-text-secondary">Not enough data yet to make recommendations.</p>
        ) : (
          <CardCarousel>
            {recommendedItems.map((b) => (
              <div key={b.id} className="w-40 shrink-0 snap-start">
                <BusinessCard business={b} />
              </div>
            ))}
          </CardCarousel>
        )}
      </section>

      {ownProfile?.uaeArea && (
        <section>
          <h2 className="mb-3 flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
            <TrendingUp className="size-4.5 text-gold" />
            Trending in {ownProfile.uaeArea}
          </h2>
          {areaTrending.isLoading ? (
            <CardCarousel>
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-52 w-40 shrink-0 rounded-lg" />
              ))}
            </CardCarousel>
          ) : areaTrendingItems.length === 0 ? (
            <p className="text-sm text-text-secondary">No businesses to show here yet.</p>
          ) : (
            <CardCarousel>
              {areaTrendingItems.map((b) => (
                <div key={b.id} className="w-40 shrink-0 snap-start">
                  <BusinessCard business={b} />
                </div>
              ))}
            </CardCarousel>
          )}
        </section>
      )}
    </div>
  );
}
