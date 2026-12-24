import type { inferRouterOutputs } from '@trpc/server';
import type { AppRouter } from '@/server/trpc/root';
import { getSiteUrl, type OgImage } from '@/lib/metadata';
// SEO Phase 4.3 — reusing the one real, existing coordinate source for
// classifieds rather than duplicating it (see `buildProductSchema`'s own
// `geo` comment below for why this is the *raw*, un-jittered centroid,
// not `getListingCoordinates`'s list-view jitter).
import { UAE_AREA_COORDINATES } from '@/lib/uae-area-coordinates';

// SEO Phase 2.1 — real inferred tRPC output types (per this phase's own
// instruction to use the actual procedures' inferred output rather than
// a loose hand-typed interface), not a second hand-maintained shape that
// could silently drift from `businesses.ts`'s real `getById`/
// `getCredentialsSummary` return values.
type RouterOutputs = inferRouterOutputs<AppRouter>;
export type BusinessDetail = RouterOutputs['businesses']['getById'];
export type BusinessCredentialsSummary = RouterOutputs['businesses']['getCredentialsSummary'];
// SEO Phase 2.3 — real inferred output of the existing `getReviews`
// procedure (see businesses.ts), reused as-is rather than a second
// hand-typed review shape. `getReviews` already returns array rows, so
// this alias is the element type of that array.
export type BusinessReview = RouterOutputs['businesses']['getReviews'][number];
// SEO Phase 2.2 — same real-inferred-output posture as the two aliases
// above. `getById`'s own return now includes the real `posterName`
// (SEO Phase 2.2's own addition to that procedure, see classifieds.ts)
// and `getListingRating`'s real per-listing average/count (see this
// file's own `buildProductSchema` comment below for why that's real,
// usable data and not the seller-performance system the task brief
// assumed it would be).
export type ClassifiedDetail = RouterOutputs['classifieds']['getById'];
export type ClassifiedListingRating = RouterOutputs['classifieds']['getListingRating'];
// SEO Phase 7.3 — real inferred output of `pages.getIndustryPage`,
// non-null (the page's own caller already `notFound()`s on a null
// result before this schema is ever built).
type IndustryPage = NonNullable<RouterOutputs['pages']['getIndustryPage']>;
// SEO Phase 7.5 — same real-inferred-output posture as every alias
// above. `JobDetail` includes this phase's own additive
// `companyBusinessLogoUrl` field (see jobs.ts's own `getById` comment);
// `EventDetail` includes this phase's own additive `organizerName`
// field (see events.ts's own `getById` comment) — both real, non-
// fabricated joins added specifically so `buildJobPostingSchema`/
// `buildEventSchema` below have real data for fields the brief asks
// for that no prior phase's procedure needed to expose.
export type JobDetail = RouterOutputs['jobs']['getById'];
export type EventDetail = RouterOutputs['events']['getById'];

// --- shared JSON-LD → <script> escaping helper -------------------------
//
// Extracted from the one prior JSON-LD precedent in this codebase
// (src/app/industries/[slug]/page.tsx, Business Directory Phase 10.4) so
// this new LocalBusiness schema doesn't duplicate the same escaping
// logic a second time. `<` is escaped to `<` so a real business/
// industry name containing `<` (or a `</script>`-shaped substring) can
// never prematurely close the `<script>` tag this JSON gets embedded
// in — the standard, narrowly-scoped fix for this exact class of XSS
// (JSON.stringify already escapes `"` inside string values, so `<` is
// the one character that actually needs it here).
export function toJsonLdScriptProps(schema: object): { __html: string } {
  return { __html: JSON.stringify(schema).replace(/</g, '\\u003c') };
}

// A plain, real-content-only string range ("AED 10 - AED 250" or a
// single "AED 40" when min === max) — never a fabricated number. Callers
// only pass a range built from real active `products.unitPrice` rows
// (see business-directory/[id]/page.tsx's own aggregate query); a
// business with no active products simply never calls this / passes
// `undefined` into `buildLocalBusinessSchema` below, so `priceRange` is
// omitted from the schema entirely rather than defaulted to anything.
export interface PriceRange {
  min: number;
  max: number;
  currency: string;
}

function formatPriceRange(range: PriceRange): string {
  const min = range.min.toFixed(2).replace(/\.00$/, '');
  const max = range.max.toFixed(2).replace(/\.00$/, '');
  return min === max ? `${range.currency} ${min}` : `${range.currency} ${min} - ${range.currency} ${max}`;
}

// schema.org LocalBusiness — plain JSON-LD object, no schema.org client
// library in this codebase (checked package.json before writing this,
// same "no dependency exists for this" posture as the industries page's
// own hand-built CollectionPage/ItemList literal it reused).
//
// Field-by-field provenance (every key here traces back to a real
// column/value — see this phase's own "don't fabricate structured data"
// standing instruction):
// - name/description: same richer-description-wins fallback SEO Phase
//   1.1 already established (`companyDescription` when set, else the
//   shorter `description`).
// - image: the exact same resolved `cover ?? logo` `OgImage` SEO Phase
//   1.2 already built for `og:image` — passed in already-resolved by
//   the caller (see `resolveContentImage` in metadata.ts), not
//   re-derived here.
// - telephone/email: real `phone`/`email` columns. NOTE — these are the
//   same fields `toDetail` (businesses.ts) nulls out for an
//   unauthenticated caller when `contactInfoVisible` is false; an
//   anonymous page load's own JSON-LD will therefore also have no
//   telephone/email, same gating this page's own visible Contact card
//   already respects — never bypassed here just to make the schema
//   "more complete."
// - address: real free-text `address`/`area`/`emirate` columns mapped
//   onto the correct schema.org `PostalAddress` type (the task's own
//   wording said `StructuredValue`, which is a real but different,
//   more generic schema.org type — `PostalAddress` is the actually
//   correct one for a postal address and is what's used here).
//   `postalCode` is omitted outright: no such column exists anywhere on
//   this table, and UAE physical addresses generally don't use postal
//   codes — inventing one would be exactly the fabricated-data this
//   project's standing instruction forbids. `postOfficeBoxNumber` is
//   populated from the real, distinct `postalAddress` (PO-Box-style
//   mailing address) column when set, for extra fidelity.
// - areaServed: the task's own literal "UAE" plain string.
// - aggregateRating: included only when `credentialsSummary.reviewCount
//   > 0` — schema.org/Google's own guidance is that an `aggregateRating`
//   with a zero review count is invalid, so the key is omitted entirely
//   (not emitted with a 0) below that threshold. SEO Phase 2.3 adds the
//   real, constant `bestRating: 5`/`worstRating: 1` bounds — this app's
//   own `business_reviews.rating` column has a real DB
//   `CHECK (rating >= 1 AND rating <= 5)` constraint (see
//   src/server/db/schema), so these are real schema-backed constants,
//   not fabricated ones.
// - review: SEO Phase 2.3's own top-3-most-recent `Review[]` array,
//   sourced from `businesses.getReviews` (already filtered server-side
//   to `moderationStatus: 'approved'` only, already `desc(createdAt)` —
//   reused as-is, not reimplemented). Deliberately independent of
//   `aggregateRating.ratingCount` above: slicing to 3 for display never
//   changes the true total count, which still comes from
//   `credentialsSummary.reviewCount`. Only attached when at least one
//   review is passed in — never an empty `review: []`, same omit-empty
//   discipline as every other optional key on this schema.
// - priceRange: only when a real `PriceRange` (backed by actual active
//   `products.unitPrice` rows) is passed in; omitted otherwise.
// - openingHoursSpecification: deliberately NOT attempted here.
//   `businessHours` is unstructured free text with no guaranteed day/
//   time format (Registration Phase 4.3's own comment on that column),
//   and schema.org's `OpeningHoursSpecification` requires structured
//   `dayOfWeek`/`opens`/`closes` values — a wrong regex parse of
//   arbitrary prose would actively mislead Google/users, which is worse
//   than omitting the field. See BLOCKERS.md #169.
export function buildLocalBusinessSchema(
  business: BusinessDetail,
  credentialsSummary: BusinessCredentialsSummary,
  image: OgImage | null,
  priceRange?: PriceRange,
  // SEO Phase 2.3 — up to 3 most-recent approved reviews (see this
  // function's own `review` field comment above). Caller
  // (business-directory/[id]/page.tsx) is responsible for the
  // slice-to-3; this function never re-slices, so passing more than 3
  // here would emit more than 3 — keep the caller's slice authoritative.
  topReviews: BusinessReview[] = [],
  // SEO Phase 7.7 — real additional `sameAs` targets: the business's
  // own social-media profile URLs (`profile.getSocialLinks`, already
  // fetched by this page for its own visible `SocialLinksDisplay`) and
  // `gmbUrl` (the new plain owner-typed Google Maps/Business Profile
  // link — see businesses.ts's own comment). Both are real, already-
  // stored URLs the caller passes in, never derived/guessed here.
  // Deduplicated against `business.website` below so a business that
  // happened to paste the same URL in both fields doesn't get it
  // listed twice.
  additionalSameAs: string[] = []
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const url = `${siteUrl}/business-directory/${business.id}`;

  // SEO Phase 1.1's own established fallback: prefer the richer
  // `companyDescription` (Business Directory Phase 11.1's longer "About"
  // narrative) when set, else the shorter `description`.
  const description = business.companyDescription ?? business.description ?? undefined;

  const address: Record<string, unknown> = {
    '@type': 'PostalAddress',
    addressCountry: 'AE',
  };
  if (business.address) address.streetAddress = business.address;
  if (business.area) address.addressLocality = business.area;
  if (business.emirate) address.addressRegion = business.emirate;
  if (business.postalAddress) address.postOfficeBoxNumber = business.postalAddress;

  // SEO Phase 7.7 — `sameAs` extended from "website only" to every
  // real URL this business has on file: website, its own Google Maps/
  // Business Profile link, and its social-media profiles. Deduplicated
  // (a business could plausibly paste the same URL into more than one
  // field) and never fabricated — every entry traces back to a real
  // column/row the caller passed in.
  const sameAs = Array.from(new Set([...(business.website ? [business.website] : []), ...additionalSameAs]));

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: business.name,
    url,
    ...(description ? { description } : {}),
    ...(image ? { image: image.url } : {}),
    ...(business.phone ? { telephone: business.phone } : {}),
    ...(business.email ? { email: business.email } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
    address,
    areaServed: 'UAE',
  };

  if (credentialsSummary.reviewCount > 0 && credentialsSummary.avgRating != null) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: credentialsSummary.avgRating,
      ratingCount: credentialsSummary.reviewCount,
      // SEO Phase 2.3 — real, DB-constraint-backed constants (see this
      // function's own header comment above), not fabricated.
      bestRating: 5,
      worstRating: 1,
    };
  }

  if (priceRange) {
    schema.priceRange = formatPriceRange(priceRange);
  }

  // SEO Phase 4.3 — `geo`/`GeoCoordinates`, only when this business has
  // real, non-null `latitude`/`longitude` (Registration Phase 7.2's
  // Google Places Autocomplete+Details flow, populated when an owner
  // picks a real address suggestion — see this project's own
  // `contact-card.tsx`, which already builds its key-free map embed off
  // these same two columns). Omitted entirely otherwise — same
  // "omit, don't fabricate" discipline every other optional field on
  // this schema already follows; there is no fallback centroid/estimate
  // for a business the way classifieds' `uaeArea` gives one below, since
  // a business's real free-text `area`/`emirate` columns aren't a closed
  // enum with a known coordinate table.
  if (business.latitude != null && business.longitude != null) {
    schema.geo = {
      '@type': 'GeoCoordinates',
      latitude: business.latitude,
      longitude: business.longitude,
    };
  }

  // SEO Phase 2.3 — `review` array, only attached when non-empty (see
  // this function's own header comment). `reviewBody` is only included
  // when `reviewText` is a real, non-empty string — `reviewText` is
  // nullable on this table (a rating with no written text is a real,
  // valid state), and schema.org's own `Review.reviewBody` is itself
  // optional, so omitting the key entirely (never an empty string) is
  // the spec-correct move here.
  if (topReviews.length > 0) {
    schema.review = topReviews.map((r) => ({
      '@type': 'Review',
      author: { '@type': 'Person', name: r.reviewerName },
      reviewRating: {
        '@type': 'Rating',
        ratingValue: r.rating,
        bestRating: 5,
        worstRating: 1,
      },
      ...(r.reviewText ? { reviewBody: r.reviewText } : {}),
      datePublished: new Date(r.createdAt).toISOString(),
    }));
  }

  return schema;
}

// --- SEO Phase 2.2 — Product schema (classifieds) -----------------------
//
// Reconciliation of the task brief's own factually-wrong assumptions
// against this app's real data model (both checked directly, not
// assumed):
//
// 1. `seller` is `Person`, never `LocalBusiness`. `classifieds.posterId`
//    references the Better Auth `user` table — classifieds sellers are
//    individual community members, not registered businesses; there is
//    no `businessId` anywhere on this table. `seller.name` is the real
//    `members.name` value already added to `getById`'s own select (see
//    classifieds.ts) — the exact same value the seller profile page
//    (`/classifieds/seller/[id]`) already renders publicly and
//    unconditionally in its own `<h1>{profile.name}</h1>`, with no
//    contactInfoVisible-style gate on it anywhere in this app. Reusing
//    it here exposes nothing the app doesn't already show an anonymous
//    visitor. Falls back to the literal `'Seller'` string only in the
//    (should-never-happen — `members` rows always exist for a real
//    poster) case the join comes back null, matching `getSellerProfile`'s
//    own identical `?? 'Seller'` fallback for the same edge case.
//
// 2. `aggregateRating` IS included when real data backs it — the task
//    brief's own wording assumed `classified_ratings` was a seller-wide
//    performance system with no per-listing concept and told this phase
//    to omit `aggregateRating` entirely. Checked the real table directly
//    (src/server/db/schema/classified-ratings.ts): `classified_ratings`
//    has a real `listingId` column (FK to `classifieds.id`, NOT to a
//    seller), a `listingId`+`reviewerId` unique constraint, and
//    `getListingRating` queries it filtered by that same `listingId` —
//    this is a genuine per-listing rating/review system, and it's
//    already rendered publicly and unconditionally on this exact page
//    (`<ClassifiedRating>`, showing the star average + review count to
//    every visitor, signed in or not). Omitting `aggregateRating` here
//    despite that real, already-public data existing would itself be
//    under-using real data for no reason — so it's included whenever
//    `rating.count > 0`, sourced from `getListingRating`, not from the
//    separate/unrelated `sellerPerformance` table (that one aggregates a
//    seller's score across sales completion/repeat-buyers/etc., not
//    review stars, and is never touched here). `ratingCount` (not
//    `reviewCount`) is used, same choice `buildLocalBusinessSchema`
//    above already made, since not every rating row has non-null
//    `reviewText` — some are star-only, so "review" is the less precise
//    term of the two schema.org offers for this exact field.
//
// 3. `offers`/price: `classifieds.price` is a single nullable `integer`
//    (never a range) — `offers` is included only when non-null;
//    `price: null` (negotiable / contact-for-price) is a real, valid
//    listing state per this schema, not a bug, and simply omits
//    `offers` entirely rather than fabricating a number. `priceCurrency`
//    is hardcoded `'AED'` — there is no separate currency column on
//    this table, and every listing in this app's whole history has been
//    AED (confirmed via SEO Phase 2.1's own recon), so this is a real
//    constant, not a fabricated one. `availability` is derived from the
//    real `status` column (`sold` -> SoldOut, else InStock) — a direct,
//    non-fabricated mapping of an existing enum value, not guessed.
//
// 4. `image`: `classifieds.photoUrls` is a real Postgres text ARRAY;
//    ALL real photo URLs are passed as an array (schema.org's
//    `Product.image` accepts a single URL or an array — an array is the
//    more complete, still 100%-real-data option) rather than only the
//    first. Omitted entirely for a listing with no photos.
//
// 5. SEO Phase 4.3 — `geo`/`GeoCoordinates`, always present (unlike
//    `buildLocalBusinessSchema`'s conditional version above):
//    `classifieds.uaeArea` is a required, non-nullable enum column
//    (Classifieds Phase 8.1's own schema comment), so every listing has
//    a real area value, and `UAE_AREA_COORDINATES` (src/lib/
//    uae-area-coordinates.ts) has a real centroid for every one of its
//    values — there is no listing for which this key would need to be
//    omitted. Deliberately the RAW table value, NOT
//    `getListingCoordinates`'s per-listing jittered variant (used only
//    by `/classifieds?view=map`'s own visual pin-separation, so
//    overlapping listings in the same area don't render as one
//    indistinguishable dot) — that jitter is a fabricated, id-seeded
//    visual offset with no real-world meaning, and structured data fed
//    to Google/crawlers should represent genuine location signal, not
//    an artificially displaced point invented purely for map-pin
//    legibility. This is therefore honestly AREA-level precision, not
//    address-level — there is no per-listing address/coordinate
//    anywhere on this table to be more precise than that. See
//    BLOCKERS.md.
export function buildProductSchema(item: ClassifiedDetail, rating: ClassifiedListingRating): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const url = `${siteUrl}/classifieds/${item.id}`;
  const images = (item.photoUrls ?? []).filter((src): src is string => !!src);

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: item.title,
    description: item.description,
    url,
    ...(images.length > 0 ? { image: images.length === 1 ? images[0] : images } : {}),
    seller: {
      '@type': 'Person',
      name: item.posterName ?? 'Seller',
    },
  };

  if (item.price != null) {
    schema.offers = {
      '@type': 'Offer',
      price: item.price,
      priceCurrency: 'AED',
      availability: item.status === 'sold' ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
      url,
    };
  }

  if (rating.count > 0 && rating.average != null) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: rating.average,
      ratingCount: rating.count,
    };
  }

  // SEO Phase 4.3 — always present, raw area centroid (see this
  // function's own header comment, point 5).
  const areaCenter = UAE_AREA_COORDINATES[item.uaeArea];
  schema.geo = {
    '@type': 'GeoCoordinates',
    latitude: areaCenter.lat,
    longitude: areaCenter.lng,
  };

  return schema;
}

// --- SEO Phase 2.2 — Service schema (business directory) ----------------
//
// Unlike classifieds, a `services` row genuinely does belong to a real
// business (`services.businessId` is a real FK to `businesses`) — a
// `provider: LocalBusiness` reference is correct and real here. Per this
// phase's own task-3 judgment call: a full nested `LocalBusiness` (with
// its own `aggregateRating`/`address`/etc. re-embedded inside every
// single Service) would be redundant — the business's own page already
// carries that complete `LocalBusiness` schema (`buildLocalBusinessSchema`
// above). Schema.org's own documentation examples for `Service.provider`
// use a minimal reference object (typically just `name`+`url`, sometimes
// `@id`) rather than a fully-populated duplicate — that's the pattern
// used here: `{'@type': 'LocalBusiness', name, url}`, where `url` points
// back at that business's own full-schema page.
//
// `ServiceLike`/`ServiceProviderRef` are small structural interfaces, not
// a `RouterOutputs['businesses']['getService']` alias — deliberately, so
// this same builder works unmodified for both `getService` (single
// service detail page) and `getServices` (this business's teaser/
// ItemList), which are two different inferred tRPC shapes that happen to
// share every field this schema actually needs (both ultimately select
// the same `services` table row, optionally photo-augmented).
export interface ServiceLike {
  id: string;
  name: string;
  description: string | null;
  price: string | null;
  currency: string;
}

export interface ServiceProviderRef {
  id: string;
  name: string;
}

export function buildServiceSchema(service: ServiceLike, business: ServiceProviderRef): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const providerUrl = `${siteUrl}/business-directory/${business.id}`;

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.name,
    ...(service.description ? { description: service.description } : {}),
    areaServed: 'UAE',
    provider: {
      '@type': 'LocalBusiness',
      name: business.name,
      url: providerUrl,
    },
  };

  // `service.price` is a single nullable `numeric(10,2)` — never a
  // range (see BLOCKERS.md #171: no real multi-price/range concept
  // exists at the single-service level in this schema, so no
  // `priceRange`/multiple-`Offer`s mechanism is fabricated here).
  // `priceCurrency` is the real per-row `currency` column (defaults to
  // 'AED' but is a real, not hardcoded, value here — unlike
  // classifieds, `services` has its own currency column).
  if (service.price != null) {
    schema.offers = {
      '@type': 'Offer',
      price: service.price,
      priceCurrency: service.currency,
      url: `${siteUrl}/business-directory/${business.id}/service/${service.id}`,
    };
  }

  return schema;
}

// SEO Phase 7.2 — real inferred output of `businesses.getQA`, which is
// already answered-only (`WHERE answerText IS NOT NULL`, see
// businesses.ts) — the exact "only official/business-answered
// questions... exclude unanswered" filter (task 3) is enforced once, at
// the query layer, not duplicated here. This function has no filtering
// logic of its own; a caller that (incorrectly) passed an unanswered row
// would still emit `acceptedAnswer.text: ""`, which is why `getQA`
// itself is the one source of truth callers must use, not a raw table
// scan.
type QaItem = RouterOutputs['businesses']['getQA'][number];

// Profile Enhancement Phase 2.3 task 3 — "export full profile as
// structured JSON-LD (Person schema)." A plain, hand-typed input shape
// (not `RouterOutputs['profile']['exportProfile']`, unlike this file's
// other builders) since `profile-export.ts`'s own `ExportSourceData` is
// the export pipeline's internal shape, not a public procedure output —
// importing it here would be backwards (schema.ts is meant to be the
// framework-agnostic builder, profile-export.ts the caller).
export type PersonSchemaInput = {
  name: string;
  photoUrl: string | null;
  occupation: string | null;
  company: string | null;
  email: string | null;
  phone: string | null;
  uaeArea: string | null;
  summary: string | null;
  skillNames: string[];
  socialLinks: { platform: string; profileUrl: string }[];
  profileUrl: string;
};

export function buildPersonSchema(input: PersonSchemaInput): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const image = input.photoUrl ? (/^https?:\/\//i.test(input.photoUrl) ? input.photoUrl : `${siteUrl}${input.photoUrl}`) : null;

  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: input.name,
    url: input.profileUrl,
    ...(image ? { image } : {}),
    ...(input.occupation ? { jobTitle: input.occupation } : {}),
    ...(input.company ? { worksFor: { '@type': 'Organization', name: input.company } } : {}),
    ...(input.summary ? { description: input.summary } : {}),
    ...(input.email ? { email: input.email } : {}),
    ...(input.phone ? { telephone: input.phone } : {}),
    ...(input.uaeArea
      ? { address: { '@type': 'PostalAddress', addressRegion: input.uaeArea, addressCountry: 'AE' } }
      : {}),
    // SEO Phase 7.5 — `workLocation`, the one Person field the original
    // Profile Enhancement Phase 2.3 build of this function didn't add.
    // Reuses the exact same real `uaeArea` value as `address` above —
    // this app has no separate "where a member works" field distinct
    // from "where they're based" (`members.uaeArea` is the only real
    // location signal on this table), so applying that one real value
    // to both applicable schema.org properties is honest (both are
    // true) rather than a second, independently-sourced fabrication.
    ...(input.uaeArea
      ? { workLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressRegion: input.uaeArea, addressCountry: 'AE' } } }
      : {}),
    ...(input.skillNames.length > 0 ? { knowsAbout: input.skillNames } : {}),
    ...(input.socialLinks.length > 0 ? { sameAs: input.socialLinks.map((s) => s.profileUrl) } : {}),
  };
}

export function buildFaqSchema(items: Pick<QaItem, 'question' | 'answerText'>[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answerText ?? '',
      },
    })),
  };
}

// SEO Phase 7.3 task 2 — extracted from `/industries/[slug]/page.tsx`'s
// own inline object (Business Directory Phase 10.4). That page was
// actually the ORIGINAL source `toJsonLdScriptProps` itself was
// extracted FROM (see this file's own header comment on that function),
// but the extraction never came full-circle — the page kept its own
// hand-rolled `JSON.stringify(...).replace(/</g, ...)` duplicate instead
// of switching to the shared helper, and its business `url` was a
// hardcoded literal domain rather than `getSiteUrl()`. Both fixed here:
// a real "audit and consolidate" finding, not a stylistic-only change —
// two independent implementations of the same escaping logic could
// silently drift apart (e.g. a future security fix landing in one, not
// the other).
export function buildIndustryCollectionSchema(page: Pick<IndustryPage, 'industry' | 'featuredBusinesses'>): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${page.industry.name} Suppliers in UAE`,
    ...(page.industry.description ? { description: page.industry.description } : {}),
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: page.featuredBusinesses.map((b, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'LocalBusiness',
          name: b.name,
          url: `${siteUrl}/business-directory/${b.id}`,
        },
      })),
    },
  };
}

// SEO Phase 7.7 — the same CollectionPage/ItemList shape as
// `buildIndustryCollectionSchema` right above, reused (not
// reimplemented) for the new `/business-directory/emirates/[emirate]`
// location landing pages. `businesses` here is deliberately a small,
// real page-1 slice (whatever the page's own grid is currently
// showing), not every business in the emirate — same "ItemList
// reflects what's actually on the page" posture the industries page's
// own version already established, not a full unpaginated crawl.
export function buildLocationCollectionSchema(input: {
  emirate: string;
  totalCount: number;
  businesses: { id: string; name: string }[];
}): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `Malayalee-Owned Businesses in ${input.emirate}`,
    description: `Directory of ${input.totalCount} Malayalee-owned business${input.totalCount === 1 ? '' : 'es'} in ${input.emirate}, UAE.`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: input.totalCount,
      itemListElement: input.businesses.map((b, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'LocalBusiness',
          name: b.name,
          url: `${siteUrl}/business-directory/${b.id}`,
        },
      })),
    },
  };
}

// --- SEO Phase 7.5 — Organization schema (homepage only) ---------------
//
// Every field traces to a real, already-existing source: `getSiteUrl()`
// (the same helper every other builder in this file already uses),
// the real `/logo.jpeg` asset `Logo` (site-header.tsx/site-footer.tsx)
// already renders site-wide, and the same admin-editable
// `site_config:tagline`/`site_config:contact_email`/
// `site_config:contact_phone` settings `SiteFooter.tsx` already reads
// (Admin Panel Upgrade) — no second, hand-copied config.
//
// The brief's own literal "logo (1200x630)" is NOT followed as-is: that
// dimension is this app's OG-image FALLBACK size (see metadata.ts's own
// `getFallbackImage` comment — a completely different asset with a
// completely different purpose, generated only when no real content
// image exists). This app's real logo is a real, existing 1133x1280
// portrait-oriented file; distorting/cropping it to 1200x630 landscape
// just to match the brief's literal number would be exactly the
// "don't degrade real content" anti-pattern SEO Phase 1.2 already
// established for content images. The real logo, at its real
// dimensions, is used as-is.
//
// `sameAs` (social profile URLs) is deliberately OMITTED. Checked
// directly: `SiteFooter.tsx`'s own `SOCIALS` array (Facebook/Instagram/
// Twitter/YouTube icons, rendered on every page) has every `href`
// hardcoded to the literal placeholder `'#'` — there is no real social
// profile URL anywhere in this codebase, `.env`, or `site_settings`.
// Feeding placeholder/fake URLs into structured data Google actually
// indexes would be worse than omitting the field entirely — same "no
// real handle, leave it unset" posture SEO Phase 1.3 took for
// `twitter:creator` until a real one existed (see BLOCKERS.md #239).
//
// `address`: no real street-level address exists for the organization
// itself (a community directory site, not a registered business with a
// physical office on file anywhere in this schema) — only region/
// country are real, honestly-asserted facts (this site's own stated
// real scope, see `DEFAULT_ORGANIZATION_TAGLINE` below: "for Malayalees
// living in Abu Dhabi"). No `geo` — inventing a city-centroid
// coordinate for an organization with no real physical address on file
// would misrepresent `geo` as a specific verified place, which is not
// what this data actually is.
//
// `DEFAULT_ORGANIZATION_TAGLINE` is exported (not a private literal in
// this file, and NOT a duplicate of the pre-existing `DEFAULT_TAGLINE`
// module-private const in site-footer.tsx) — `site-footer.tsx` now
// imports THIS constant instead, so schema.ts (a plain lib file every
// caller already depends on) is the one real source of truth, rather
// than a router file (admin.ts's own live-sample check, see admin.ts)
// having to import a UI component file just to reuse a string.
export const DEFAULT_ORGANIZATION_TAGLINE = 'A trusted directory and community hub for Malayalees living in Abu Dhabi.';

export interface OrganizationSchemaInput {
  logo: OgImage | null;
  tagline: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
}

export function buildOrganizationSchema(input: OrganizationSchemaInput): Record<string, unknown> {
  const siteUrl = getSiteUrl();

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${siteUrl}/#organization`,
    name: 'Abu Dhabi Malayalees',
    alternateName: SITE_ALTERNATE_NAMES,
    url: siteUrl,
    areaServed: { '@type': 'City', name: 'Abu Dhabi' },
    knowsLanguage: ['ml', 'en'],
    description: input.tagline ?? DEFAULT_ORGANIZATION_TAGLINE,
    ...(input.logo ? { logo: input.logo.url } : {}),
    address: {
      '@type': 'PostalAddress',
      addressRegion: 'Abu Dhabi',
      addressCountry: 'AE',
    },
  };

  if (input.contactEmail || input.contactPhone) {
    schema.contactPoint = {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      availableLanguage: ['Malayalam', 'English'],
      ...(input.contactEmail ? { email: input.contactEmail } : {}),
      ...(input.contactPhone ? { telephone: input.contactPhone } : {}),
    };
  }

  return schema;
}

// --- SEO Phase 7.5 — JobPosting schema ----------------------------------
//
// Google's real `employmentType` enum (https://schema.org/employmentType
// as Google's own Job Posting structured-data guide restricts it — the 8
// real accepted values) has no 1:1 match for this app's own `job_type`
// Postgres enum (`full_time` | `part_time` | `contract` | `internship` |
// `freelance` | `other` — see enums.ts). `contract` and `freelance` are
// two genuinely DISTINCT values in this app's own data model that both
// plausibly map to schema.org's `CONTRACTOR` — collapsing both into the
// same value would lose a real distinction this app's own schema draws,
// so `contract` (the more literal match) maps to `CONTRACTOR` and
// `freelance` maps to `OTHER` rather than a fabricated 9th enum value
// schema.org doesn't define.
const JOB_EMPLOYMENT_TYPE_MAP: Record<string, string> = {
  full_time: 'FULL_TIME',
  part_time: 'PART_TIME',
  contract: 'CONTRACTOR',
  internship: 'INTERN',
  freelance: 'OTHER',
  other: 'OTHER',
};

// Field-by-field provenance:
// - title/description/datePosted: real `title`/`description`/
//   `createdAt` columns.
// - validThrough: only when `job.expiresAt` is real and non-null (a
//   job posted with no expiry is a real, valid state on this table —
//   see jobs.ts's own `notExpired` filter — not fabricated to satisfy
//   Google's own "recommended" guidance).
// - hiringOrganization: `job.company` (free text) is always real;
//   `url`/`logo` are only added when `job.companyBusinessId` is set —
//   SEO Phase 5.3's own real name-match heuristic (jobs.ts's `getById`,
//   reused as-is here, not re-derived) — never a fabricated/generic
//   site logo standing in for a specific, unverified employer.
// - jobLocation / jobLocationType / applicantLocationRequirements:
//   Google's own documented JobPosting guidance — a fully remote role
//   sets `jobLocationType: 'TELECOMMUTE'` + `applicantLocationRequirements`
//   and omits `jobLocation`; an onsite role sets `jobLocation` only.
//   Google has no dedicated "hybrid" schema.org value — its own
//   documented advice for a role that's partly remote is to treat it as
//   onsite (the role still has a real physical base), which is the
//   mapping used here for `remoteType: 'hybrid'`, not an invented third
//   state schema.org doesn't define. `applicantLocationRequirements`
//   for a remote role is deliberately COUNTRY-level (`AE`), not
//   city-level — this job board's own `area` column defaults to
//   'Abu Dhabi' regardless of remote status (see jobs.ts schema
//   comment), so it isn't a reliable "applicants must be in exactly
//   this city" signal for a genuinely remote role; country-level is the
//   one real, honest granularity this app's own data actually supports.
// - baseSalary: only when `job.salaryVisible` is true AND at least one
//   of `salaryMin`/`salaryMax` is set — the exact same gate
//   `formatSalary` (job-card.tsx) already uses to decide whether to
//   show a salary on the visible page at all. Never bypassed here just
//   to make the schema "more complete" — same privacy posture
//   `buildLocalBusinessSchema`'s own telephone/email gating comment
//   documents above (BLOCKERS.md #239).
export function buildJobPostingSchema(job: JobDetail): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const url = `${siteUrl}/jobs/${job.id}`;

  const hiringOrganization: Record<string, unknown> = {
    '@type': 'Organization',
    name: job.company,
  };
  if (job.companyBusinessId) {
    hiringOrganization.url = `${siteUrl}/business-directory/${job.companyBusinessId}`;
    if (job.companyBusinessLogoUrl) {
      hiringOrganization.logo = /^https?:\/\//i.test(job.companyBusinessLogoUrl)
        ? job.companyBusinessLogoUrl
        : `${siteUrl}${job.companyBusinessLogoUrl}`;
    }
  }

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description: job.description,
    datePosted: new Date(job.createdAt).toISOString(),
    ...(job.expiresAt ? { validThrough: new Date(job.expiresAt).toISOString() } : {}),
    employmentType: JOB_EMPLOYMENT_TYPE_MAP[job.employmentType] ?? 'OTHER',
    hiringOrganization,
    url,
  };

  if (job.remoteType === 'remote') {
    schema.jobLocationType = 'TELECOMMUTE';
    schema.applicantLocationRequirements = {
      '@type': 'Country',
      name: 'United Arab Emirates',
    };
  } else {
    schema.jobLocation = {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: job.area,
        addressCountry: 'AE',
      },
    };
  }

  if (job.salaryVisible && (job.salaryMin != null || job.salaryMax != null)) {
    const unitText = job.salaryPeriod === 'hour' ? 'HOUR' : job.salaryPeriod === 'year' ? 'YEAR' : 'MONTH';
    const value: Record<string, unknown> =
      job.salaryMin != null && job.salaryMax != null && job.salaryMin !== job.salaryMax
        ? { '@type': 'QuantitativeValue', minValue: job.salaryMin, maxValue: job.salaryMax, unitText }
        : { '@type': 'QuantitativeValue', value: job.salaryMin ?? job.salaryMax, unitText };
    schema.baseSalary = {
      '@type': 'MonetaryAmount',
      currency: job.salaryCurrency,
      value,
    };
  }

  return schema;
}

// --- SEO Phase 7.5 — Event schema ---------------------------------------
//
// Field-by-field provenance:
// - name/description/startDate/endDate/url: real columns, same
//   `getById` gate (`status: 'published'`) as every other real field
//   this file's other builders already rely on their own caller's gate
//   for.
// - image: same already-resolved `OgImage | null` pattern
//   `buildLocalBusinessSchema` takes — caller passes in the same
//   resolved `event.featuredImage` its own `generateMetadata` already
//   computed via `resolveContentImage`, never re-derived here.
// - eventStatus: hardcoded to `EventScheduled`. This is a real, derived
//   fact, not a fabricated default — `events.getById` only ever returns
//   a row that already passed `WHERE status = 'published'` (see
//   events.ts); a cancelled/draft/completed event 404s before this
//   builder is ever called, so every real instance of this schema
//   genuinely IS a scheduled event.
// - eventAttendanceMode/location: mapped from the real `eventType`
//   enum (`online`/`offline`/`hybrid`). `online` uses a `VirtualLocation`
//   (real `virtualLink`) only; `offline` uses a `Place` (real
//   `venue`/`address`/`city`/`country`) only; `hybrid` includes both
//   when both are real/present. No `geo` — this table has no
//   latitude/longitude column at all (checked directly against
//   events.ts's own schema), so there is no real coordinate to attach;
//   inventing one (e.g. from `city` via a lookup table the way
//   classifieds' `UAE_AREA_COORDINATES` does) isn't attempted since
//   `city` here is free text, not a closed enum with a known centroid
//   table. See BLOCKERS.md #239.
// - organizer: `event.organizerName` — a real join onto the real
//   `user.name` behind this event's own `organizerId` (this phase's own
//   additive field, see events.ts's `getById` comment) — the actual
//   person who created the event, not a fabricated stand-in for "Abu
//   Dhabi Malayalees" (the site itself did not organize any given
//   member-submitted community event; attributing it to the site would
//   misrepresent a real fact this app already tracks correctly via
//   `organizerId`). Omitted only in the should-never-happen case the
//   join comes back null (a live event's `organizerId` FK is
//   `notNull`+cascade-on-delete, so its referenced user row always
//   exists for any row this builder ever sees).
// - aggregateRating: deliberately NOT attempted. Checked directly: no
//   event-review/rating table or feature exists anywhere in this
//   codebase (unlike businesses' `business_reviews` or classifieds'
//   `classified_ratings`) — fabricating one here would violate this
//   project's own standing "don't invent structured data with no real
//   backing" instruction. See BLOCKERS.md #239.
export function buildEventSchema(event: EventDetail, image: OgImage | null): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const url = `${siteUrl}/events/${event.id}`;

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    description: event.description,
    url,
    startDate: new Date(event.startDate).toISOString(),
    endDate: new Date(event.endDate).toISOString(),
    ...(image ? { image: image.url } : {}),
    eventStatus: 'https://schema.org/EventScheduled',
  };

  const attendanceModeMap: Record<string, string> = {
    offline: 'https://schema.org/OfflineEventAttendanceMode',
    online: 'https://schema.org/OnlineEventAttendanceMode',
    hybrid: 'https://schema.org/MixedEventAttendanceMode',
  };
  schema.eventAttendanceMode = attendanceModeMap[event.eventType] ?? attendanceModeMap.offline;

  const hasPlace = !!(event.venue || event.address || event.city);
  const place = hasPlace
    ? {
        '@type': 'Place',
        ...(event.venue ? { name: event.venue } : {}),
        address: {
          '@type': 'PostalAddress',
          ...(event.address ? { streetAddress: event.address } : {}),
          ...(event.city ? { addressLocality: event.city } : {}),
          ...(event.country ? { addressCountry: event.country } : {}),
        },
      }
    : null;
  const virtualLocation = event.virtualLink ? { '@type': 'VirtualLocation', url: event.virtualLink } : null;

  if (event.eventType === 'online') {
    if (virtualLocation) schema.location = virtualLocation;
  } else if (event.eventType === 'hybrid') {
    const locations = [place, virtualLocation].filter((loc): loc is NonNullable<typeof loc> => !!loc);
    if (locations.length > 0) schema.location = locations.length === 1 ? locations[0] : locations;
  } else if (place) {
    schema.location = place;
  }

  if (event.organizerName) {
    schema.organizer = { '@type': 'Person', name: event.organizerName };
  }

  return schema;
}

// --- SEO Phase 7.5 — BreadcrumbList schema ------------------------------
//
// Generic, reusable by any page that already has a REAL, visible
// breadcrumb trail rendered in its own JSX — deliberately not added to
// every "category-ish" page the brief's own task 6 vaguely gestures at
// ("category pages/nested nav"). Wired into `/categories/[slug]`
// (the brief's own named use case, and a page with a real, pre-existing
// visible `<nav aria-label="Breadcrumb">`); NOT wired into
// `/business-directory/[id]`, which has no visible breadcrumb UI of its
// own to mirror — JSON-LD should describe what's actually on the page,
// never an invented navigational structure. See BLOCKERS.md #239.
//
// `items` must already be in the same top-to-bottom order the caller's
// own visible breadcrumb nav renders; this function does no reordering/
// dedup of its own — a thin, honest mirror of whatever real breadcrumb
// JSX the caller already has, not a second independently-derived
// hierarchy that could drift from what's visibly on the page.
export interface BreadcrumbItem {
  name: string;
  url: string;
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

// SEO Phase 7.3 task 5 — "if JSON-LD generation fails, gracefully skip
// (log error, don't render invalid JSON)." Every `build*Schema` function
// above is called directly in a Server Component's render path — an
// uncaught throw there would crash the WHOLE page over what is, from a
// visitor's perspective, purely decorative structured data. Wraps any
// builder call, returning `null` (which every call site's own existing
// `{jsonLd && <script>...}` conditional already treats as "omit this
// block entirely" — the same convention already used for a business
// with no active services, no FAQ, etc.) instead of letting the
// exception propagate. Logs via `console.error` so a real generation
// bug is still visible in `pm2 logs`, not silently swallowed.
export function safeBuildSchema<T>(build: () => T): T | null {
  try {
    return build();
  } catch (err) {
    console.error('[schema] failed to build JSON-LD, skipping:', err);
    return null;
  }
}

// SEO Phase 7.3 task 3 — "validate against schema.org," used by
// `admin.getJsonLdAudit`'s own live-sample checks. Deliberately NOT a
// full schema.org vocabulary/shape validator (that's Google's own Rich
// Results Test's job, task 4's own real external tool — reimplementing
// it would be redundant, and this app has no offline schema.org
// ontology to validate against anyway) — this checks the small set of
// structural rules that are actually this app's own responsibility to
// get right: real `@context`/`@type`, that the object survives a JSON
// round-trip (catches `BigInt`/circular-reference cases `JSON.stringify`
// itself would throw on — none of this app's builders use either, but a
// future one could), and each known `@type`'s own minimum required
// field per its real schema.org definition (`LocalBusiness`/`Product`/
// `Service` all require `name`; `FAQPage` requires a non-empty
// `mainEntity` where every `Question` has both a `name` and a non-empty
// `acceptedAnswer.text`; `CollectionPage` requires `name`).
export function validateJsonLdSchema(schema: unknown): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (typeof schema !== 'object' || schema === null) {
    return { valid: false, errors: ['Schema is not an object'] };
  }
  const obj = schema as Record<string, unknown>;

  if (obj['@context'] !== 'https://schema.org') errors.push('Missing or incorrect "@context" (expected "https://schema.org")');
  const type = obj['@type'];
  if (typeof type !== 'string' || type.length === 0) errors.push('Missing or empty "@type"');

  try {
    JSON.parse(JSON.stringify(obj));
  } catch {
    errors.push('Schema does not survive a JSON round-trip (non-serializable value present)');
  }

  if (typeof type === 'string') {
    // SEO Phase 7.5 — 'Organization'/'Person' added to the existing
    // require-"name" group (both real schema.org types whose minimum
    // required field, same as LocalBusiness/Product/Service/
    // CollectionPage, is a non-empty `name`).
    if (['LocalBusiness', 'Product', 'Service', 'CollectionPage', 'Organization', 'Person'].includes(type) && !obj.name) {
      errors.push(`"${type}" is missing required "name"`);
    }
    if (type === 'FAQPage') {
      const mainEntity = obj.mainEntity;
      if (!Array.isArray(mainEntity) || mainEntity.length === 0) {
        errors.push('"FAQPage" is missing a non-empty "mainEntity" array');
      } else {
        mainEntity.forEach((q: unknown, i: number) => {
          const question = q as Record<string, unknown>;
          if (!question?.name) errors.push(`mainEntity[${i}] is missing "name"`);
          const answer = question?.acceptedAnswer as Record<string, unknown> | undefined;
          if (!answer?.text) errors.push(`mainEntity[${i}] is missing "acceptedAnswer.text"`);
        });
      }
    }
    // SEO Phase 7.5 — 'JobPosting' uses `title`, not `name` (real
    // schema.org field name — checked directly, not assumed), so it's
    // deliberately not in the require-"name" group above. Mirrors
    // Google's own real JobPosting structured-data requirements:
    // title/description/datePosted/hiringOrganization.name always
    // required, plus EITHER a real `jobLocation` OR the
    // TELECOMMUTE+applicantLocationRequirements remote-job pair —
    // exactly the two shapes `buildJobPostingSchema` above ever emits.
    if (type === 'JobPosting') {
      if (!obj.title) errors.push('"JobPosting" is missing required "title"');
      if (!obj.description) errors.push('"JobPosting" is missing required "description"');
      if (!obj.datePosted) errors.push('"JobPosting" is missing required "datePosted"');
      const hiringOrg = obj.hiringOrganization as Record<string, unknown> | undefined;
      if (!hiringOrg?.name) errors.push('"JobPosting" is missing required "hiringOrganization.name"');
      const hasJobLocation = !!obj.jobLocation;
      const hasRemoteRequirements = obj.jobLocationType === 'TELECOMMUTE' && !!obj.applicantLocationRequirements;
      if (!hasJobLocation && !hasRemoteRequirements) {
        errors.push('"JobPosting" needs either "jobLocation" or ("jobLocationType": "TELECOMMUTE" + "applicantLocationRequirements")');
      }
    }
    // SEO Phase 7.5 — 'Event' real minimum: `name`/`startDate`/
    // `location` (Google's own Event structured-data requirements).
    if (type === 'Event') {
      if (!obj.name) errors.push('"Event" is missing required "name"');
      if (!obj.startDate) errors.push('"Event" is missing required "startDate"');
      if (!obj.location) errors.push('"Event" is missing required "location"');
    }
    // SEO Phase 7.5 — 'BreadcrumbList' real minimum: a non-empty
    // `itemListElement` array where every entry has `position`/`name`/
    // `item` — mirrors the existing FAQPage `mainEntity` per-item check
    // just above.
    if (type === 'BreadcrumbList') {
      const itemListElement = obj.itemListElement;
      if (!Array.isArray(itemListElement) || itemListElement.length === 0) {
        errors.push('"BreadcrumbList" is missing a non-empty "itemListElement" array');
      } else {
        itemListElement.forEach((el: unknown, i: number) => {
          const entry = el as Record<string, unknown>;
          if (typeof entry?.position !== 'number') errors.push(`itemListElement[${i}] is missing numeric "position"`);
          if (!entry?.name) errors.push(`itemListElement[${i}] is missing "name"`);
          if (!entry?.item) errors.push(`itemListElement[${i}] is missing "item"`);
        });
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

/** Spellings people search for. Google uses these to pick the site name. */
const SITE_ALTERNATE_NAMES = ['Abudhabi Malayalees', 'അബുദാബി മലയാളികൾ'];

export function buildWebSiteSchema(): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    name: 'Abu Dhabi Malayalees',
    alternateName: SITE_ALTERNATE_NAMES,
    url: `${siteUrl}/`,
    inLanguage: ['en', 'ml'],
    publisher: { '@id': `${siteUrl}/#organization` },
  };
}

export interface ArticleSchemaInput {
  type: 'NewsArticle' | 'Article';
  headline: string;
  description: string | null;
  path: string;
  image: OgImage | null;
  publishedAt: Date | null;
  modifiedAt?: Date | null;
  language?: string;
  source?: { name: string; url: string } | null;
}

export function buildArticleSchema(input: ArticleSchemaInput): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const organization = { '@type': 'Organization', '@id': `${siteUrl}/#organization`, name: 'Abu Dhabi Malayalees', url: siteUrl };
  return {
    '@context': 'https://schema.org',
    '@type': input.type,
    headline: input.headline,
    ...(input.description ? { description: input.description } : {}),
    mainEntityOfPage: `${siteUrl}${input.path}`,
    ...(input.image ? { image: [input.image.url] } : {}),
    ...(input.publishedAt ? { datePublished: input.publishedAt.toISOString() } : {}),
    ...(input.modifiedAt ? { dateModified: input.modifiedAt.toISOString() } : {}),
    inLanguage: input.language ?? 'en',
    ...(input.source ? { citation: { '@type': 'CreativeWork', name: input.source.name, url: input.source.url } } : {}),
    author: organization,
    publisher: organization,
  };
}
