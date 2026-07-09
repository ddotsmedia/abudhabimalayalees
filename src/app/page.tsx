import { Suspense } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { ForbiddenBanner } from '@/components/forbidden-banner';
import { Hero } from '@/components/home/hero';
import { PopularCategories } from '@/components/home/popular-categories';
import { FeaturedListings } from '@/components/home/featured-listings';
import { TrustStrip } from '@/components/home/trust-strip';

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
        <FeaturedListings />
        <TrustStrip />
      </main>
      <SiteFooter />
    </>
  );
}
