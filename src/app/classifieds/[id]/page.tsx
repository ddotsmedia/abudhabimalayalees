import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { TRPCError } from '@trpc/server';
import { MapPin, Lock, Phone, Tag, BadgeCheck } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { Button } from '@/components/ui/button';
import { auth } from '@/lib/auth';
import { getServerCaller } from '@/lib/trpc/server';
import { CLASSIFIED_CATEGORY_LABELS, CLASSIFIED_CONDITION_LABELS, formatPrice } from '@/components/classifieds/classified-constants';
import { ClassifiedGallery } from '@/components/classifieds/classified-gallery';
import { ClassifiedVideoPlayer } from '@/components/classifieds/classified-video-player';
import { MarkSoldButton } from '@/components/classifieds/mark-sold-button';
import { ListingQrCode } from '@/components/classifieds/listing-qr-code';
import { ClassifiedRating } from '@/components/classifieds/classified-rating';
import { RelatedListings } from '@/components/classifieds/related-listings';
import { SellerPerformanceCard } from '@/components/classifieds/seller-performance-card';
import { MessageSellerButton } from '@/components/classifieds/message-seller-button';
import { getServerLocale } from '@/lib/i18n/server';
import { getPageMetadata, getOgTypeOverride, resolveContentImage } from '@/lib/metadata';
import { OgTypeMeta } from '@/components/seo/og-type-meta';
import { buildProductSchema, safeBuildSchema, toJsonLdScriptProps } from '@/lib/schema';
import { UAE_AREA_COORDINATES } from '@/lib/uae-area-coordinates';

// SEO Phase 4.3 — task 4's new map embed. Mirrors `contact-card.tsx`'s
// exact key-free `google.com/maps?q=...&output=embed` URL pattern
// (Registration Phase 11.2's business map embed), fed by the listing's
// `uaeArea` -> `UAE_AREA_COORDINATES` RAW centroid — deliberately NOT
// `getListingCoordinates`'s jittered variant (see `buildProductSchema`'s
// own comment in src/lib/schema.ts for the full reasoning). This page
// has no per-listing lat/lng column to be more precise than area-level
// with, and that's an honest privacy positive for a seller who never
// gave an exact address in the first place.
function classifiedMapEmbedSrc(uaeArea: keyof typeof UAE_AREA_COORDINATES): string {
  const { lat, lng } = UAE_AREA_COORDINATES[uaeArea];
  return `https://www.google.com/maps?q=${lat},${lng}&output=embed`;
}

// SEO Phase 1.1 — thin wrapper over the centralized getPageMetadata.
// Same NOT_FOUND catch as the page body below — `getById` also 404s a
// sold/expired listing for anyone but its own owner/admin (see
// classifieds.ts), so this never generates real metadata for a listing
// an anonymous visitor's own page load wouldn't be able to see either.
//
// SEO Phase 1.2 — `photoUrls` (a Postgres text ARRAY column) is real
// per-listing photo data; its first element is used as the primary
// image, resolved once via `resolveContentImage`. `og:type` ('product')
// is a raw <meta> tag rendered in this page's own JSX below, same
// reconciliation as the business page — see metadata.ts's own comment.
export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  // SEO Phase 7.4 — same `?lang=` -> `og:locale` wiring as the business
  // detail page's own generateMetadata (see that file's comment); reads
  // the same override RelatedListings' SEO Phase 7.1 translation uses.
  const { lang } = await searchParams;
  const locale = await getServerLocale(lang);
  const caller = await getServerCaller();
  const item = await caller.classifieds.getById({ id }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });
  if (!item) return getPageMetadata({ pageType: 'notFound', entityLabel: 'Listing' });

  const image = await resolveContentImage(item.photoUrls?.[0]);
  return getPageMetadata({
    pageType: 'classifiedDetail',
    title: item.title,
    description: item.description,
    category: item.category,
    uaeArea: item.uaeArea,
    condition: item.condition,
    path: `/classifieds/${id}`,
    image,
    locale,
  });
}

// SEO Phase 1.2 — see BUSINESS_OG_TYPE's own comment in
// business-directory/[id]/page.tsx; identical reasoning, 'product'
// instead of 'business.business'.
const CLASSIFIED_OG_TYPE = getOgTypeOverride('classifiedDetail');

export default async function ClassifiedDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const { id } = await params;
  // SEO Phase 7.1 -- see business-directory/[id]/page.tsx's own comment
  // on the `?lang=` hreflang alternate-URL scheme.
  const { lang } = await searchParams;
  const locale = await getServerLocale(lang);
  const caller = await getServerCaller();

  const item = await caller.classifieds.getById({ id }).catch((err) => {
    if (err instanceof TRPCError && err.code === 'NOT_FOUND') return null;
    throw err;
  });

  if (!item) notFound();

  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });
  const isOwner = session?.user?.id === item.posterId;
  const price = formatPrice(item.price);
  // Host, not a hardcoded domain — this app is still live-routed on
  // preview.abudhabimalayalees.com and an sslip.io host too (see
  // CLAUDE.md), and Nginx passes the original Host through unaltered
  // (`proxy_set_header Host $host` on every vhost pointing at this app).
  const listingUrl = `https://${requestHeaders.get('host') ?? 'abudhabimalayalees.com'}/classifieds/${item.id}`;

  // SEO Phase 2.2 — task 1/2's own Product schema. `getListingRating` is
  // the same real per-listing average/count this page's own
  // `<ClassifiedRating>` component already fetches client-side and
  // renders publicly (star average + review count) — fetched again
  // here server-side for the schema, not re-derived from a different
  // (and, per this file's own recon, unrelated) source. See
  // `buildProductSchema`'s own comment in src/lib/schema.ts for the
  // full seller-is-Person / aggregateRating-is-real reconciliation.
  const rating = await caller.classifieds.getListingRating({ listingId: item.id });
  // SEO Phase 7.3 task 5 -- wrapped so a generation bug skips the schema
  // block instead of crashing the whole page.
  const jsonLd = safeBuildSchema(() => buildProductSchema(item, rating));

  return (
    <>
      {/* SEO Phase 1.2 — real og:type override; React 19 hoists this
          <meta> into <head> regardless of where in the tree it renders. */}
      {CLASSIFIED_OG_TYPE && <OgTypeMeta content={CLASSIFIED_OG_TYPE} />}
      <SiteHeader />
      {/* SEO Phase 2.2 — same placement convention as the business-
          directory/industries pages' own JSON-LD: right after
          <SiteHeader />. */}
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={toJsonLdScriptProps(jsonLd)} />}
      <main className="flex flex-1 flex-col bg-background">
        <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6">
          {item.waitingForApproval && (
            <p role="status" className="mb-4 rounded-xl border border-[#f2c14e] bg-[#fff8e1] p-4 text-[#4a3500]">Thank you. An admin will check this before others can see it.</p>
          )}
          <Link href="/classifieds" className="inline-flex min-h-11 items-center text-sm text-gold hover:underline">
            &larr; Back to classifieds
          </Link>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
          <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
            {item.videoUrl && <ClassifiedVideoPlayer videoUrl={item.videoUrl} />}
            <ClassifiedGallery photoUrls={item.photoUrls ?? []} photoAltTexts={item.photoAltTexts} title={item.title} />

            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="flex w-fit items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs text-text-secondary">
                    <Tag className="size-3" />
                    {CLASSIFIED_CATEGORY_LABELS[item.category] ?? item.category}
                  </span>
                  {item.category !== 'rooms' && (
                    <span className="w-fit rounded-full bg-muted px-2.5 py-1 text-xs text-text-secondary">
                      {CLASSIFIED_CONDITION_LABELS[item.condition] ?? item.condition}
                    </span>
                  )}
                </div>
                <h1 className="mt-2 font-heading text-2xl font-semibold text-foreground">{item.title}</h1>
                <span className="mt-1 flex items-center gap-1 text-sm text-text-secondary">
                  <MapPin className="size-4" />
                  {item.uaeArea}
                </span>
                {item.posterIsVerified && (
                  <span className="mt-1 flex w-fit items-center gap-1 text-sm font-medium text-gold">
                    <BadgeCheck className="size-4" />
                    Verified Seller
                  </span>
                )}
              </div>
              {price && <p className="text-xl font-semibold text-gold">{price}</p>}
            </div>

            {item.status === 'sold' && (
              <span className="w-fit rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-text-secondary">
                Sold
              </span>
            )}

            {item.needsReview && !item.waitingForApproval && (
              <span className="w-fit rounded-full bg-error/15 px-2.5 py-1 text-xs font-medium text-error">
                Not approved. You can change it and send it again.
              </span>
            )}

            <p className="whitespace-pre-line text-sm text-foreground/90">{item.description}</p>

            {/* SEO Phase 4.3 task 4 — area-level map embed, placed right
                after the description and before the contact section,
                near the area text above (this page's own single-column
                layout has no sidebar slot the way the business
                directory's ContactCard has, so this is the next most
                sensible position for it). */}
            <div className="overflow-hidden rounded-lg border border-border">
              <iframe
                src={classifiedMapEmbedSrc(item.uaeArea)}
                title={`Map showing the approximate area (${item.uaeArea}) for this listing`}
                className="h-48 w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>

            <div className="border-t border-border pt-4">
              {item.contactInfoVisible ? (
                item.contactPhone ? (
                  <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <Button render={<a href={`tel:${item.contactPhone}`} />} className="bg-gold text-gold-foreground hover:bg-gold/85">
                      <Phone className="size-4" />
                      {item.contactPhone}
                    </Button>
                    <ListingQrCode listingUrl={listingUrl} title={item.title} contactPhone={item.contactPhone} />
                  </div>
                ) : (
                  <p className="text-sm text-text-secondary">No contact number on file.</p>
                )
              ) : (
                <div className="flex flex-col items-center gap-2 text-sm text-text-secondary">
                  <span className="flex items-center gap-1.5">
                    <Lock className="size-4" />
                    Sign in to view the contact number
                  </span>
                  <Button
                    render={<Link href={`/login?redirect=/classifieds/${item.id}`} />}
                    className="bg-gold text-gold-foreground hover:bg-gold/85"
                  >
                    Sign in
                  </Button>
                </div>
              )}
            </div>

            {!isOwner && (
              <div className="border-t border-border pt-4">
                <MessageSellerButton listingId={item.id} listingTitle={item.title} />
              </div>
            )}

            {isOwner && item.status === 'active' && (
              <div className="border-t border-border pt-4">
                <MarkSoldButton id={item.id} />
              </div>
            )}

            <SellerPerformanceCard sellerId={item.posterId} />

            <ClassifiedRating listingId={item.id} isOwner={isOwner} />
          </div>

          <aside>
            <RelatedListings listingId={item.id} locale={locale} />
          </aside>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
