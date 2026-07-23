import Link from 'next/link';
import { ArrowRight, Trophy } from 'lucide-react';
import { BusinessCard } from '@/components/business-directory/business-card';
import { getServerCaller } from '@/lib/trpc/server';

const HOMEPAGE_TOP_BUSINESSES_LIMIT = 8;

// SEO Phase 5.3 task 3 -- "homepage links to top categories, top
// businesses (homepage SEO hub strategy)." `PopularCategories`/
// `BrowseByIndustry` already cover "top categories"; this is the missing
// "top businesses" half. Deliberately NOT `NearbyBusinesses` (geolocation-
// gated, 'use client', renders nothing until a real browser coordinate
// resolves -- invisible to any crawler, which never grants a geolocation
// permission) and NOT `FeaturedSuppliersCarousel`'s `featured.
// getFeaturedForHomepage` (an admin-curated paid-placement-style
// campaign that may have zero active rows at any given time, and is
// already rendered on /business-directory itself, not `/`). This is a
// genuine Server Component (public, cheap, same posture as
// `BrowseByIndustry`) reusing `businesses.list`'s own default ranking
// (`isFeatured desc, verificationLevel desc, name asc` -- see
// businesses.ts) so it always renders real businesses whenever any exist,
// with zero dependency on browser permissions or admin campaign setup --
// the one part of the homepage guaranteed to give a crawler real
// `/business-directory/[id]` links every time.
export async function TopBusinesses() {
  const caller = await getServerCaller();
  const { items } = await caller.businesses.list({ page: 1 });
  const top = items.slice(0, HOMEPAGE_TOP_BUSINESSES_LIMIT);
  if (top.length === 0) return null;

  return (
    <section className="px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-heading text-2xl font-semibold text-foreground sm:text-3xl">
            <Trophy className="size-6 text-gold" strokeWidth={1.75} />
            Top Businesses
          </h2>
          <Link href="/business-directory" className="flex items-center gap-1 text-sm font-medium text-gold hover:underline">
            Browse all businesses
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {top.map((business) => (
            <BusinessCard key={business.id} business={business} />
          ))}
        </div>
      </div>
    </section>
  );
}
