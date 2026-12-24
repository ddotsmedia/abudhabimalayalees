import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { TRPCError } from '@trpc/server';
import { BookOpen, HelpCircle, MapPin, Package, Star, Store, Tag } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import WishlistButton from '@/components/business/wishlist';
import { SiteFooter } from '@/components/site-footer';
import { CATEGORY_LABELS } from '@/components/business-directory/business-card';
import { getServerCaller } from '@/lib/trpc/server';
import { getUiVersion } from '@/lib/ui-version';
import { V2Profile } from '@/components/v2/v2-profile';
import { getPageMetadata, getSiteUrl, getOgTypeOverride, resolveContentImage } from '@/lib/metadata';
import { OgTypeMeta } from '@/components/seo/og-type-meta';
import { JsonLd } from '@/components/seo/json-ld';
import { buildBreadcrumbSchema, buildLocalBusinessSchema, buildServiceSchema, safeBuildSchema, toJsonLdScriptProps } from '@/lib/schema';
import { VerificationBadges } from '@/components/directory/verification-badges';
import { CoverBanner } from '@/components/directory/cover-banner';
import { BusinessVideoPlayer } from '@/components/business-directory/business-video-player';
import { BusinessTourSection } from '@/components/business-directory/business-tour-section';
import { SocialLinksDisplay } from '@/components/directory/social-links-display';
import { ProfileQrButton } from '@/components/directory/profile-qr-button';
import { BusinessReviewsSection } from '@/components/business-directory/business-reviews-section';
import { PresenceDot } from '@/components/directory/presence-dot';
import { LiveViewCount } from '@/components/directory/live-view-count';
import { BusinessRatingAndBadges } from '@/components/business-directory/review-badges';
import { VerificationTierBadge } from '@/components/business-directory/verification-tier-badge';
import { SupplierTypeBadges } from '@/components/business-directory/supplier-type-badges';
import { AttributeBadges } from '@/components/business-directory/attribute-badges';
import { CredentialsCardGrid } from '@/components/business-directory/credentials-badges';
import { CertificationsGrid } from '@/components/business-directory/certifications-grid';
import { BulkOrderSpecialistBadge, BulkOrderTierTable } from '@/components/business-directory/bulk-order-info';
import { BusinessServicesDisplay } from '@/components/business-directory/business-services-display';
import { BusinessAboutSection } from '@/components/business-directory/business-about-section';
import { ContactCard } from '@/components/business-directory/contact-card';
import { InquiryButton } from '@/components/business-directory/inquiry-button';
import { BusinessComparisonPicker } from '@/components/business-directory/business-comparison-picker';
import { getServerLocale } from '@/lib/i18n/server';
import { translate } from '@/lib/i18n/translate';
import { RichTextContent } from '@/components/editor/rich-text-content';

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
  if ((await getUiVersion()) === 'v2') {
    return (
      <>
        <SiteHeader />
        <BusinessSchema id={id} />
        <V2Profile id={id} />
        <SiteFooter />
      </>
    );
  }
  // SEO Phase 7.1 -- `?lang=` is this app's hreflang alternate-URL scheme
  // (query param, not a `/ar/...` path prefix -- see BLOCKERS.md for why).
  // Only affects this page's own directly-translated strings below +
  // BusinessAboutSection's headings, not the global site chrome (header/
  // nav/footer), which stays governed by the `locale` cookie as always.
  const { lang } = await searchParams;
  const locale = await getServerLocale(lang);
  const caller = await getServerCaller();

  const business = await caller.businesses.getById({ id }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });

  if (!business) notFound();

  const badges = await caller.profile.getVerifications({ businessId: business.id });
  const socialLinks = await caller.profile.getSocialLinks({ businessId: business.id });
  const caseStudies = await caller.businesses.getCaseStudies({ businessId: business.id });
  // Business Directory Phase 9.1 -- same server-side fetch-for-teaser
  // pattern as caseStudies right above (public, read-once data, no
  // reason for a second client round trip just to show a count). Only
  // page 1 is needed -- `total` is enough to decide whether the teaser
  // link below renders at all.
  const productsTeaser = await caller.businesses.getProducts({ businessId: business.id, page: 1 });
  // SEO Phase 7.2 -- same server-side teaser-count fetch pattern as
  // productsTeaser right above. Unlike case studies/products, the
  // teaser link below always renders regardless of count (a visitor can
  // always ask a new question, even with zero answered ones yet).
  const qaTeaser = await caller.businesses.getQA({ businessId: business.id });
  // Business Directory Phase 8.3 task 3 -- fetched server-side like
  // badges/socialLinks/caseStudies right above (this is public,
  // read-once-per-page-load data, no reason for a second client-side
  // trpc.useQuery round trip the way BusinessRatingAndBadges below
  // uses one -- that component re-polls after a visitor submits a
  // review; nothing on this page can change a credential mid-visit).
  const credentialsSummary = await caller.businesses.getCredentialsSummary({ businessId: business.id });
  // Business Directory Phase 9.3 -- same server-side fetch-for-display
  // pattern as credentialsSummary right above (public, read-once data,
  // no reason for a client round trip on initial load).
  const bulkOrderInfo = await caller.businesses.getBulkOrderInfo({ businessId: business.id });

  // SEO Phase 2.1 -- task 2/3's own LocalBusiness schema. `image` reuses
  // the exact same `resolveContentImage(cover ?? logo)` resolution this
  // page's own `generateMetadata` above already runs for `og:image` --
  // recomputed here (Server Component render vs. metadata generation are
  // separate function invocations in Next's App Router, so there is no
  // single shared value to pass between them) rather than re-derived
  // with different logic. `priceRange` is the fresh min/max aggregate
  // query added alongside `getCredentialsSummary` (see that procedure's
  // own comment in businesses.ts) -- `null` for a business with no
  // active products or with active products spanning more than one
  // currency, never a fabricated range.
  const schemaImage = await resolveContentImage(business.coverImageUrl ?? business.logoUrl);
  const priceRange = await caller.businesses.getPriceRange({ businessId: business.id });
  // SEO Phase 2.3 — task 2's own additional server-side `getReviews`
  // call, purely for the JSON-LD `review` array below (the visible
  // Reviews section further down the page still fetches its own copy
  // client-side via `BusinessReviewsSection` — same "separate fetch for
  // structured data" pattern as `servicesTeaser` above). `getReviews`
  // already filters to `moderationStatus: 'approved'` and orders
  // `desc(createdAt)`; sliced to the first 3 (most recent) here for
  // display in the schema only — `credentialsSummary.reviewCount` (used
  // inside `buildLocalBusinessSchema`'s own `aggregateRating`) is a
  // separate, unsliced true total and is never affected by this slice.
  const allReviews = await caller.businesses.getReviews({ businessId: business.id });
  const topReviews = allReviews.slice(0, 3);
  // SEO Phase 7.3 task 5 -- wrapped so a generation bug (e.g. a
  // malformed field on one specific business) skips the schema block
  // rather than crashing the whole profile page.
  // SEO Phase 7.7 -- `sameAs` now also includes this business's own
  // `gmbUrl` (the new manual Google Maps link) and every real social
  // link `socialLinks` (fetched above, same data `SocialLinksDisplay`
  // already renders) already has a URL for.
  const additionalSameAs = [business.gmbUrl, ...socialLinks.map((l) => l.profileUrl)].filter((u): u is string => !!u);
  const jsonLd = safeBuildSchema(() =>
    buildLocalBusinessSchema(business, credentialsSummary, schemaImage, priceRange ?? undefined, topReviews, additionalSameAs)
  );

  // SEO Phase 2.2 — task 3's own "your call whether to add both"
  // enhancement: an ItemList of this business's own active services,
  // alongside the existing inline `<BusinessServicesDisplay>` teaser
  // section below (that component fetches its own list client-side via
  // trpc.useQuery; this is a small, separate server-side fetch for the
  // schema only, same "public read-once data, fetched again for
  // structured data" pattern as `priceRange`/`credentialsSummary`
  // above). Only page 1 (`SERVICE_PAGE_SIZE`) is used — same as
  // `productsTeaser` above, this is a teaser-scoped enhancement, not a
  // full paginated crawl. Omitted entirely (no second <script>) when
  // the business has zero active services, rather than emitting an
  // empty ItemList.
  const servicesTeaser = await caller.businesses.getServices({ businessId: business.id, page: 1 });
  // SEO Phase 7.3 task 5 -- same safeBuildSchema wrap as jsonLd above;
  // a single malformed service in this list could otherwise throw
  // partway through the .map() and take the whole page down with it.
  const servicesJsonLd =
    servicesTeaser.items.length > 0
      ? safeBuildSchema(() => ({
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          itemListElement: servicesTeaser.items.map((service, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            item: buildServiceSchema(service, business),
          })),
        }))
      : null;

  return (
    <>
      {/* SEO Phase 1.2 — real og:type override, see BUSINESS_OG_TYPE's
          own comment above; React 19 hoists this <meta> into <head>
          regardless of where in the tree it renders. */}
      {BUSINESS_OG_TYPE && <OgTypeMeta content={BUSINESS_OG_TYPE} />}
      <SiteHeader />
      {/* SEO Phase 2.1 -- same placement convention as the industries
          page's own CollectionPage schema: right after <SiteHeader />. */}
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={toJsonLdScriptProps(jsonLd)} />}
      {/* SEO Phase 2.2 — second, separate JSON-LD block for this
          business's own services ItemList (not merged into the
          LocalBusiness schema above, and not wrapped in a CollectionPage
          the way the industries page's own ItemList is — this page's
          primary entity is the LocalBusiness itself, not a collection). */}
      {servicesJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={toJsonLdScriptProps(servicesJsonLd)} />}
      <main className="flex flex-1 flex-col bg-background">
        <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
          <div className="flex items-center justify-between">
            <Link href="/business-directory" className="text-sm text-gold hover:underline">
              &larr; Back to business directory
            </Link>
            <div className="flex items-center gap-2">
              {/* Business Directory Phase 13.1 task 2 -- placed alongside
                  the existing QR button in this same header row, the
                  most natural "profile-level action" spot on the page. */}
              <BusinessComparisonPicker currentBusinessId={business.id} currentBusinessName={business.name} />
              <ProfileQrButton target={{ businessId: business.id }} label={business.name} />
            </div>
          </div>

          <CoverBanner coverImageUrl={business.coverImageUrl} coverImageAttribution={business.coverImageAttribution} alt={`${business.name}'s cover photo`} />

          <div className="mt-4 flex flex-col items-center gap-4 rounded-lg border border-border bg-card p-8 text-center shadow-sm">
            <div className="relative">
              <div className="relative flex size-24 items-center justify-center overflow-hidden rounded-full bg-gold/10 text-gold">
                {business.logoUrl ? (
                  // SEO Phase 6.1 task 2 -- same "no cover photo means
                  // this logo is the real LCP candidate" reasoning as
                  // /directory/[id]'s profile photo.
                  <Image
                    src={business.logoUrl}
                    alt={business.logoAltText || `${business.name} - Logo`}
                    fill
                    sizes="96px"
                    priority={!business.coverImageUrl}
                    className="object-cover"
                  />
                ) : (
                  <Store className="size-10" strokeWidth={1.5} />
                )}
              </div>
              {business.isFeatured && (
                <span className="absolute -top-1 -right-1 flex size-6 items-center justify-center rounded-full bg-gold text-gold-foreground">
                  <Star className="size-3.5" fill="currentColor" strokeWidth={0} />
                </span>
              )}
            </div>

            <div>
              <div className="flex items-center gap-1">
                <h1 className="font-heading text-2xl font-semibold text-gold-foreground">{business.name}</h1>
                <WishlistButton id={business.id} name={business.name} />
              </div>
              {/* SEO Phase 5.3 task 1 -- "business profile links to related
                  categories," with task 2's own literal descriptive-anchor
                  example ("Browse [Category] businesses" over generic
                  "more"). Was plain text with no link at all before this
                  phase. */}
              <Link
                href={`/business-directory?category=${business.category}`}
                className="mt-1 flex items-center justify-center gap-1.5 text-text-secondary hover:text-gold hover:underline"
              >
                <Tag className="size-4" />
                {translate(locale, 'businessDirectory.browseCategoryBusinesses', {
                  category: CATEGORY_LABELS[business.category] ?? business.category,
                })}
              </Link>
              {/* Registration Phase 4.2 task 3 — "Verified Business" already
                  comes through as a normal badge above once approved (the
                  `business` badge is kept in sync by admin.verifyBusiness);
                  "Under Review" isn't a granted badge at all, just this
                  business's own `verificationStatus`, so it's rendered
                  separately rather than added to VerificationBadges. */}
              {business.verificationStatus === 'pending' && (
                <div className="mt-2">
                  <span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-xs font-medium text-blue-600">
                    {translate(locale, 'businessDirectory.underReview')}
                  </span>
                </div>
              )}
              <div className="mt-1.5 flex items-center justify-center gap-3">
                <PresenceDot kind="business" id={business.id} />
                <LiveViewCount kind="business" id={business.id} initialViews={business.views} />
              </div>
              {badges.length > 0 && (
                <div className="mt-2">
                  <VerificationBadges badges={badges} />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 text-sm text-text-secondary">
              {business.area && (
                <span className="flex items-center gap-1">
                  <MapPin className="size-4" />
                  {business.area}, {business.emirate}
                </span>
              )}
            </div>

            {business.descriptionHtml ? (
              <RichTextContent html={business.descriptionHtml} className="max-w-md text-sm text-foreground/90" />
            ) : (
              business.description && <p className="max-w-md text-sm text-foreground/90">{business.description}</p>
            )}

            <SocialLinksDisplay links={socialLinks} />
          </div>

          {/* Business Directory Phase 11.2 task 3 -- the prominent
              contact section, replacing the old inline phone/whatsapp/
              email block and the compact "Website" link that used to
              sit in the hero row above (ContactCard now owns website
              display too, so that link isn't duplicated) -- see that
              component's own comment for the "prominent" placement
              reconciliation. */}
          <ContactCard business={business} />

          {/* Business Directory Phase 11.3 task 1 -- the "Contact
              Supplier" lead-gen CTA, right after the contact card
              itself (the most prominent position this single-column
              page has -- see that component's own comment on the
              "top-right/sticky" reconciliation). */}
          <div className="mt-4">
            <InquiryButton businessId={business.id} businessName={business.name} source="business_page" />
          </div>

          {/* Registration Phase 6.3 task 3 — brief says "above gallery",
              but this page has no gallery section at all (nothing in this
              codebase gives a business its own photo gallery yet); placed
              directly below the main profile card instead, the next most
              sensible position. See BLOCKERS.md. */}
          {business.videoUrl && (
            <div className="mt-4">
              <BusinessVideoPlayer
                videoUrl={business.videoUrl}
                videoTitle={business.videoTitle}
                videoDescription={business.videoDescription}
                videoThumbnailUrl={business.videoThumbnailUrl}
              />
            </div>
          )}

          {/* FEATURE: 360° Virtual Tours — same "no gallery section
              exists, place after video" reasoning as BusinessVideoPlayer
              right above. */}
          <div className="mt-4">
            <BusinessTourSection businessId={business.id} />
          </div>

          {/* Business Directory Phase 11.1 task 3 -- the rich "About"
              section, placed right after the video and before the
              case-studies/products teasers -- a fuller narrative about
              the company belongs before the credibility/catalog
              content further down the page. `getById`'s own full-row
              select already carries these fields (see businesses.ts's
              own `getAbout` comment), so no extra fetch here. */}
          <BusinessAboutSection business={business} businessName={business.name} locale={locale} />

          {caseStudies.length > 0 && (
            <Link
              href={`/business-directory/${business.id}/case-studies`}
              className="mt-4 flex items-center justify-center gap-2 rounded-lg border border-border bg-card p-4 text-sm font-medium text-gold shadow-sm hover:bg-gold/5"
            >
              <BookOpen className="size-4" />
              {caseStudies.length} Case Stud{caseStudies.length === 1 ? 'y' : 'ies'}
            </Link>
          )}

          {/* Business Directory Phase 9.1 task 3 -- teaser link to the
              dedicated products grid page, same "only render if there's
              something to show" pattern as the case-studies teaser
              right above. */}
          {productsTeaser.total > 0 && (
            <Link
              href={`/business-directory/${business.id}/products`}
              className="mt-4 flex items-center justify-center gap-2 rounded-lg border border-border bg-card p-4 text-sm font-medium text-gold shadow-sm hover:bg-gold/5"
            >
              <Package className="size-4" />
              {productsTeaser.total} Product{productsTeaser.total === 1 ? '' : 's'}
            </Link>
          )}

          {/* SEO Phase 7.2 -- teaser link to the new Q&A page, same
              styling as the case-studies/products teasers above. Always
              rendered (not gated on qaTeaser.length > 0) since asking a
              new question is always available. */}
          <Link
            href={`/business-directory/${business.id}/qa`}
            className="mt-4 flex items-center justify-center gap-2 rounded-lg border border-border bg-card p-4 text-sm font-medium text-gold shadow-sm hover:bg-gold/5"
          >
            <HelpCircle className="size-4" />
            {qaTeaser.length > 0 ? `${qaTeaser.length} Question${qaTeaser.length === 1 ? '' : 's'} Answered` : 'Questions & Answers'}
          </Link>

          <div className="mt-4 flex flex-col items-center gap-4 rounded-lg border border-border bg-card p-6">
            {/* Business Directory Phase 8.1 task 4 — placed alongside
                Phase 1.3's own review-badges display for visual
                consistency (same card, same spot visitors already look
                for trust signals), but kept a distinct element — this is
                a compliance/trust tier, not a review-derived badge. */}
            <VerificationTierBadge level={business.verificationLevel} />
            <BusinessRatingAndBadges businessId={business.id} badges={business.reviewBadges} />
            {/* Business Directory Phase 8.2 task 3 — "shows supplier type
                badges," near (not merged into) the trust/review badges
                right above — a business-model classification, not a
                trust/quality signal, so SupplierTypeBadges uses its own
                visually distinct (slate, not gold) chip style. */}
            <SupplierTypeBadges types={business.supplierTypes} />
            {/* FEATURE: Verification System + Digital Badges — the 4
                genuinely new attribute badges, same "own visually
                distinct chip style, placed near not merged into" posture
                as SupplierTypeBadges right above. */}
            <AttributeBadges businessId={business.id} />
            {/* Business Directory Phase 9.3 task 3 -- "shows 'Bulk Order
                Specialist' badge if enabled," placed in the same
                trust-signal card as the verification tier / review /
                supplier-type badges above it -- a fourth, visually
                distinct (emerald) badge in that same row rather than a
                new card of its own. */}
            <BulkOrderSpecialistBadge visible={bulkOrderInfo.bulkOrderCapable} />
          </div>

          {/* Business Directory Phase 8.3 task 3 -- "detail page shows
              credentials section prominently (grid of credential
              cards)," placed right after the trust/review/supplier-type
              badges card above -- credibility signals grouped together,
              before the services/products catalog below. */}
          <div className="mt-4">
            <CredentialsCardGrid data={credentialsSummary} />
          </div>

          {/* Business Directory Phase 8.4 task 3 -- the actual
              per-certification detail grid (logo, issuer, category-
              colored border, expiry status, search/sort), placed right
              after CredentialsCardGrid's own bare certification-count
              chip -- that chip never had a destination for a visitor to
              click through to individual certifications until now. */}
          <CertificationsGrid businessId={business.id} />

          {/* Business Directory Phase 9.3 task 3 -- discount tier table,
              shown right after the certifications grid (near the other
              credibility/credential content) only when the business has
              actually enabled bulk ordering. */}
          {bulkOrderInfo.bulkOrderCapable && bulkOrderInfo.tiers.length > 0 && (
            <div className="mt-4 flex flex-col gap-2">
              <h2 className="font-heading text-sm font-semibold text-foreground">
                {translate(locale, 'businessDirectory.bulkOrderPricing')}
              </h2>
              <BulkOrderTierTable tiers={bulkOrderInfo.tiers} minQuantity={bulkOrderInfo.bulkOrderMinQuantity} />
            </div>
          )}

          <BusinessServicesDisplay businessId={business.id} businessName={business.name} />

          <BusinessReviewsSection businessId={business.id} businessOwnerId={business.ownerId} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
