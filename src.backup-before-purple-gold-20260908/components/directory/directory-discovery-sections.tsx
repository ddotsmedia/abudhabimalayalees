'use client';

import Link from 'next/link';
import { Sparkles, Tags, TrendingUp } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { trpc } from '@/lib/trpc/client';
import { Skeleton } from '@/components/ui/skeleton';
import { MemberCard } from '@/components/directory/member-card';
import { CardCarousel } from '@/components/directory/card-carousel';

// `discovery.getPopularProfiles` returns a member-shaped or a
// business-shaped row depending on the literal `type` passed at the call
// site, so its inferred type is a union of both — TS can't narrow that
// union from the input alone. Every call in this file passes
// `type: 'members'`, so this cast just tells TS what's already true at
// runtime, the same way every other `type`-discriminated call in this
// phase does (see business-discovery-sections.tsx's own identical note).
type MemberDiscoveryCard = {
  id: string;
  name: string;
  photo: string | null;
  photoAltText: string | null;
  careerLevel: string | null;
  uaeArea: string | null;
  occupation: string | null;
  isFeatured: boolean;
};

// Registration Phase 7.4 tasks 3/4 — sits below the search bar on
// /directory. "Recommended for you" needs the signed-in viewer's own
// `user.id` to score other members against (task 2's own "takes
// user_id"); an anonymous visitor, or a signed-in member with nothing
// scored (no skills/area/career level set yet), falls back to
// `getPopularProfiles` instead of showing an empty section — every
// candidate here already passes the same public-profile gate
// `members.list` uses, so nothing here can leak a restricted profile.
export function DirectoryDiscoverySections() {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const signedIn = !sessionPending && !!session?.user;

  const { data: ownProfile } = trpc.members.getOwnProfile.useQuery(undefined, { enabled: signedIn });

  const recommended = trpc.discovery.getRecommendations.useQuery({ userId: session?.user?.id ?? '' }, { enabled: signedIn });
  const hasRecommendations = (recommended.data?.length ?? 0) > 0;

  const popular = trpc.discovery.getPopularProfiles.useQuery(
    { type: 'members', limit: 6 },
    { enabled: !sessionPending && (!signedIn || (recommended.isFetched && !hasRecommendations)) }
  );

  const areaTrending = trpc.discovery.getPopularProfiles.useQuery(
    { type: 'members', area: ownProfile?.uaeArea ?? undefined, limit: 6 },
    { enabled: !!ownProfile?.uaeArea }
  );

  const trendingSkills = trpc.discovery.getTrendingSkills.useQuery({ limit: 10 });

  const showRecommended = signedIn && hasRecommendations;
  const recommendedItems = (showRecommended ? recommended.data! : (popular.data ?? [])) as MemberDiscoveryCard[];
  const areaTrendingItems = (areaTrending.data ?? []) as MemberDiscoveryCard[];
  const recommendedLoading = signedIn ? recommended.isLoading || (hasRecommendations === false && !recommended.isFetched) : popular.isLoading;
  const recommendedTitle = showRecommended ? 'Recommended for you' : 'Popular in the community';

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
            {recommendedItems.map((m) => (
              <div key={m.id} className="w-40 shrink-0 snap-start">
                <MemberCard member={m} />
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
            <p className="text-sm text-text-secondary">No members to show here yet.</p>
          ) : (
            <CardCarousel>
              {areaTrendingItems.map((m) => (
                <div key={m.id} className="w-40 shrink-0 snap-start">
                  <MemberCard member={m} />
                </div>
              ))}
            </CardCarousel>
          )}
        </section>
      )}

      {(trendingSkills.data?.length ?? 0) > 0 && (
        <section>
          <h2 className="mb-3 flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
            <Tags className="size-4.5 text-gold" />
            Trending skills
          </h2>
          <div className="flex flex-wrap gap-2">
            {trendingSkills.data!.map((s) => (
              <Link
                key={s.id}
                href={`/directory?skill=${s.slug}`}
                className="rounded-full border border-gold/30 bg-gold/10 px-3 py-1.5 text-sm font-medium text-foreground/90 transition-colors hover:bg-gold/20"
              >
                {s.name} <span className="text-text-secondary">({s.usageCount})</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
