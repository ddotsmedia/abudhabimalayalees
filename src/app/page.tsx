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
import { ForBusinessesSection } from '@/components/home/for-businesses-section';
import { getUiVersion } from '@/lib/ui-version';
import { V2Home } from '@/components/v2/v2-home';
import { getSetting } from '@/lib/settings';
import { getPageMetadata, resolveContentImage } from '@/lib/metadata';
import { buildOrganizationSchema, buildWebSiteSchema, safeBuildSchema, toJsonLdScriptProps } from '@/lib/schema';
import { JsonLd } from '@/components/seo/json-ld';
import { SITE_INFO } from '@/lib/site-info';

export const metadata = getPageMetadata({ pageType: 'homepage' });

export default async function Home() {
  // SEO Phase 7.5 — Organization schema, homepage only. Reuses the same
  // admin-editable `site_config:*` settings SiteFooter.tsx already
  // reads (no second, hand-copied config) and the same real
  // `resolveContentImage` helper every other page's own `og:image`
  // resolution already uses for the real, un-distorted `/logo.jpeg`
  // asset (see schema.ts's own `buildOrganizationSchema` header comment
  // for why this is NOT forced to the brief's literal "1200x630" — that
  // size belongs to a different asset with a different purpose).
  const [tagline, contactEmail, contactPhone, logo] = await Promise.all([
    getSetting('site_config:tagline'),
    getSetting('site_config:contact_email'),
    getSetting('site_config:contact_phone'),
    resolveContentImage('/logo.jpeg'),
  ]);
  const jsonLd = safeBuildSchema(() =>
    buildOrganizationSchema({
      logo,
      tagline,
      contactEmail: contactEmail || null,
      contactPhone: contactPhone || SITE_INFO.adminContactPhone,
    })
  );

  if ((await getUiVersion()) === 'v2') {
    return (
      <>
        <SiteHeader />
        {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={toJsonLdScriptProps(jsonLd)} />}
        <JsonLd build={buildWebSiteSchema} />
        <Suspense fallback={null}>
          <ForbiddenBanner />
        </Suspense>
        <V2Home />
        <SiteFooter />
      </>
    );
  }

  return (
    <>
      <SiteHeader />
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={toJsonLdScriptProps(jsonLd)} />}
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
        {/* Expose Business Registration — fully static (no query), so
            no Suspense boundary needed like the data-fetching sections
            above. */}
        <ForBusinessesSection />
        <TrustStrip />
      </main>
      <SiteFooter />
    </>
  );
}
