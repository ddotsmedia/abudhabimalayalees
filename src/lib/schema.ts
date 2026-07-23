import type { inferRouterOutputs } from '@trpc/server';
import type { AppRouter } from '@/server/trpc/root';
import { getSiteUrl, type OgImage } from '@/lib/metadata';

// SEO Phase 2.1 — real inferred tRPC output types (per this phase's own
// instruction to use the actual procedures' inferred output rather than
// a loose hand-typed interface), not a second hand-maintained shape that
// could silently drift from `businesses.ts`'s real `getById`/
// `getCredentialsSummary` return values.
type RouterOutputs = inferRouterOutputs<AppRouter>;
export type BusinessDetail = RouterOutputs['businesses']['getById'];
export type BusinessCredentialsSummary = RouterOutputs['businesses']['getCredentialsSummary'];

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
//   (not emitted with a 0) below that threshold.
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
  priceRange?: PriceRange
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

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: business.name,
    url,
    ...(description ? { description } : {}),
    ...(image ? { image: image.url } : {}),
    ...(business.phone ? { telephone: business.phone } : {}),
    ...(business.email ? { email: business.email } : {}),
    ...(business.website ? { sameAs: [business.website] } : {}),
    address,
    areaServed: 'UAE',
  };

  if (credentialsSummary.reviewCount > 0 && credentialsSummary.avgRating != null) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: credentialsSummary.avgRating,
      ratingCount: credentialsSummary.reviewCount,
    };
  }

  if (priceRange) {
    schema.priceRange = formatPriceRange(priceRange);
  }

  return schema;
}
