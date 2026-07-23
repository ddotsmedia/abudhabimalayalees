import { Suspense } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { ForbiddenBanner } from '@/components/forbidden-banner';
import { Hero } from '@/components/home/hero';
import { PopularCategories } from '@/components/home/popular-categories';
import { FeaturedListings } from '@/components/home/featured-listings';
import { TrustStrip } from '@/components/home/trust-strip';
import { NearbyBusinesses } from '@/components/home/nearby-businesses';
import { BrowseByIndustry } from '@/components/home/browse-by-industry';
import { TopBusinesses } from '@/components/home/top-businesses';

export default function Home() {
  return (
    <>
      <SiteHeader />
      <Suspense fallback={null}>
        <ForbiddenBanner />
      </Suspense>
      <main className="flex flex-1 flex-col">
        <Hero />
        <PopularCategories />
        {/* Business Directory Phase 10.1 task 5 -- "Businesses in
            [Current City]," placed right after the category grid so a
            visitor who grants location access sees it early, before
            the more generic FeaturedListings section. Renders nothing
            at all (no reserved space, no skeleton) unless/until a real
            emirate resolves -- see nearby-businesses.tsx. */}
        <NearbyBusinesses />
        <FeaturedListings />
        {/* SEO Phase 5.3 task 3 -- "homepage links to... top businesses,"
            unconditional and always server-rendered (see top-businesses.tsx's
            own comment for why this is a real addition, not a duplicate of
            NearbyBusinesses/FeaturedSuppliersCarousel). */}
        <Suspense fallback={null}>
          <TopBusinesses />
        </Suspense>
        {/* Business Directory Phase 10.4 task 4 -- "homepage link to
            'Browse by Industry'," a real Server Component so it's
            wrapped in its own Suspense boundary rather than blocking
            the rest of the page on its query. */}
        <Suspense fallback={null}>
          <BrowseByIndustry />
        </Suspense>
        <TrustStrip />
      </main>
      <SiteFooter />
    </>
  );
}
