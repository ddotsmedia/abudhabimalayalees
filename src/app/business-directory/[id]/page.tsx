import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { TRPCError } from '@trpc/server';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { getServerCaller } from '@/lib/trpc/server';
import { V2Profile } from '@/components/v2/v2-profile';
import { getPageMetadata, getSiteUrl, getOgTypeOverride, resolveContentImage } from '@/lib/metadata';
import { OgTypeMeta } from '@/components/seo/og-type-meta';
import { JsonLd } from '@/components/seo/json-ld';
import { buildBreadcrumbSchema, buildLocalBusinessSchema, safeBuildSchema, toJsonLdScriptProps } from '@/lib/schema';
import { BusinessAboutSection } from '@/components/business-directory/business-about-section';
import { getServerLocale } from '@/lib/i18n/server';

// SEO Phase 1.1 — thin wrapper over the centralized getPageMetadata.
// `getById` already gates to `status: 'published'` (see businesses.ts),
// so a still-draft business's page 404s the same way it does for an
// anonymous visitor loading the page itself — this never generates
// metadata for an unpublished listing.
//
// SEO Phase 1.2 — task 2's own literal "cover_image if available, else
// logo" fallback: `coverImageUrl ?? logoUrl ?? null`, resolved once via
// `resolveContentImage` (real dimensions when readable); `getPageMetadata`
// itself falls back further to the shared generated image when both are
// null. `og:type` ('business.business') is emitted as a raw <meta> tag
// in this page's own JSX below (see the `getOgTypeOverride` import and
// metadata.ts's own reconciliation comment) — `openGraph.type` is
// deliberately NOT set for this pageType, so there is exactly one
// og:type tag, not two.
export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  // SEO Phase 7.4 — reads the same `?lang=` override the page body below
  // already resolves (see BusinessAboutSection's own SEO Phase 7.1
  // partial translation), so `og:locale` reflects the language actually
  // rendered to a crawler fetching this exact URL, not just the
  // visitor's cookie-based UI locale.
  const { lang } = await searchParams;
  const locale = await getServerLocale(lang);
  const caller = await getServerCaller();
  const business = await caller.businesses.getById({ id }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });
  if (!business) return getPageMetadata({ pageType: 'notFound', entityLabel: 'Business' });

  const image = await resolveContentImage(business.coverImageUrl ?? business.logoUrl);
  return getPageMetadata({
    pageType: 'business',
    name: business.name,
    description: business.description,
    companyDescription: business.companyDescription,
    category: business.category,
    emirate: business.emirate,
    verificationLevel: business.verificationLevel,
    path: `/business-directory/${id}`,
    image,
    locale,
  });
}

// SEO Phase 1.2 — see the og:type reconciliation comment in
// metadata.ts: Next's typed `openGraph.type` union has no 'business'/
// 'business.business' value (and casting to it would throw at render
// time), and its `other` catch-all renders `name=`, not `property=`, so
// neither gets a real `<meta property="og:type">` tag onto the page.
// React 19's native support for hoisting a `<meta>` rendered anywhere
// in a Server Component's tree up into the real document `<head>` is
// the one path that actually produces that literal tag — rendered once,
// below, only when this pageType has an override configured.
const BUSINESS_OG_TYPE = getOgTypeOverride('business');

/** What Google reads about the business: address, phone, rating, reviews and social links. */
async function BusinessSchema({ id }: { id: string }) {
  const caller = await getServerCaller();
  const business = await caller.businesses.getById({ id }).catch(() => null);
  if (!business) return null;
  const [social, credentials, image, priceRange, reviews] = await Promise.all([
    caller.profile.getSocialLinks({ businessId: id }),
    caller.businesses.getCredentialsSummary({ businessId: id }),
    resolveContentImage(business.coverImageUrl ?? business.logoUrl),
    caller.businesses.getPriceRange({ businessId: id }),
    caller.businesses.getReviews({ businessId: id }),
  ]);
  const sameAs = [business.gmbUrl, ...social.map((l) => l.profileUrl)].filter((u): u is string => !!u);
  const jsonLd = safeBuildSchema(() => buildLocalBusinessSchema(business, credentials, image, priceRange ?? undefined, reviews.slice(0, 3), sameAs));
  return (
    <>
      {BUSINESS_OG_TYPE && <OgTypeMeta content={BUSINESS_OG_TYPE} />}
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={toJsonLdScriptProps(jsonLd)} />}
      <JsonLd
        build={() =>
          buildBreadcrumbSchema([
            { name: 'Home', url: getSiteUrl() },
            { name: 'Businesses', url: `${getSiteUrl()}/business-directory` },
            { name: business.name, url: `${getSiteUrl()}/business-directory/${id}` },
          ])
        }
      />
    </>
  );
}

export default async function BusinessDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const { id } = await params;
  return (
    <>
      <SiteHeader />
      <BusinessSchema id={id} />
      <V2Profile id={id} />
      <SiteFooter />
    </>
  );
}
