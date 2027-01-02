import Image from 'next/image';
import Link from 'next/link';
import { Award, MapPin, Package, Phone, Star, Store } from 'lucide-react';
import { CardCarousel } from '@/components/directory/card-carousel';
import { CATEGORY_LABELS } from '@/components/business-directory/business-card';
import { SUPPLIER_TYPE_LABELS } from '@/components/business-directory/supplier-type-badges';
import type { CertificateCategory, SupplierType } from '@/server/db/schema/enums';

// Business Directory Phase 13.1 -- the exact shape
// `comparison.compareBusinesses` returns, hand-mirrored here rather than
// inferred via `AppRouter` -- same "local type matching the procedure's
// own row shape" convention `ProductRow` (products-grid.tsx) and
// `QuoteRow` (my-quote-requests-view.tsx) already use throughout this
// codebase, not `inferRouterOutputs` (checked: not used anywhere in this
// project's history).
export type ComparisonBusiness = {
  id: string;
  name: string;
  logoUrl: string | null;
  category: string;
  area: string | null;
  emirate: string;
  foundedYear: number | null;
  yearsInBusiness: number | null;
  supplierTypes: SupplierType[];
  avgRating: number | null;
  reviewCount: number;
  certifications: { id: string; name: string; issuer: string | null; category: CertificateCategory }[];
  keyProducts: { id: string; name: string; unitPrice: string; currency: string }[];
  website: string | null;
  address: string | null;
  postalAddress: string | null;
  contactInfoVisible: boolean;
  phone: string | null;
  alternatePhone: string | null;
  whatsapp: string | null;
  email: string | null;
  alternateEmail: string | null;
  wechatId: string | null;
};

// "Differences highlighted" (task 2's own instruction) -- returns the
// index set of every business tied for the best value on a given
// higher-is-better metric, ignoring nulls (a business with no data on a
// metric is never the "winner," but also never penalized against
// businesses that do have data). `bestIsLowest` flips the comparison for
// the one metric where a smaller number wins (price).
function winningIndices(values: (number | null)[], bestIsLowest = false): Set<number> {
  const real = values.filter((v): v is number => v != null);
  if (real.length === 0) return new Set();
  const best = bestIsLowest ? Math.min(...real) : Math.max(...real);
  const set = new Set<number>();
  values.forEach((v, i) => {
    if (v === best) set.add(i);
  });
  return set;
}

// There is no single "business price" field anywhere on this schema
// (task 2's own note) -- this derives a real, defensible price range
// straight from the same `keyProducts` sample the response already
// returns (cheapest-first, capped at 3 -- see comparison.ts's own
// comment), rather than inventing a stored business-level price.
function priceRangeFor(business: ComparisonBusiness): { label: string; sortValue: number | null } {
  if (business.keyProducts.length === 0) return { label: 'No pricing data', sortValue: null };
  const prices = business.keyProducts.map((p) => Number(p.unitPrice));
  const currency = business.keyProducts[0].currency;
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const label = min === max ? `${currency} ${min.toLocaleString()}` : `${currency} ${min.toLocaleString()} - ${currency} ${max.toLocaleString()}`;
  return { label, sortValue: min };
}

const WINNER_CLASS = 'font-semibold text-gold-text';

function BusinessHeaderCell({ business }: { business: ComparisonBusiness }) {
  return (
    <Link href={`/business-directory/${business.id}`} className="flex flex-col items-center gap-2 text-center hover:opacity-90">
      <div className="relative flex size-14 items-center justify-center overflow-hidden rounded-full bg-gold/10 text-gold">
        {business.logoUrl ? (
          <Image src={business.logoUrl} alt={business.name} fill sizes="56px" className="object-cover" />
        ) : (
          <Store className="size-6" strokeWidth={1.5} />
        )}
      </div>
      <div>
        <p className="font-heading text-sm font-semibold text-foreground">{business.name}</p>
        <p className="text-xs text-text-secondary">{CATEGORY_LABELS[business.category] ?? business.category}</p>
        {business.area && (
          <p className="mt-0.5 flex items-center justify-center gap-1 text-xs text-text-secondary">
            <MapPin className="size-3" />
            {business.area}, {business.emirate}
          </p>
        )}
      </div>
    </Link>
  );
}

// Desktop -- one column per business, one row per metric. `winningIndices`
// bolds/golds the standout value(s) in each row, same "reuse existing
// gold token, don't invent a new color" convention every prior phase's
// UI work in this app follows (see globals.css's own `--gold-text`).
function BusinessComparisonTable({ businesses }: { businesses: ComparisonBusiness[] }) {
  const ratingWinners = winningIndices(businesses.map((b) => b.avgRating));
  const yearsWinners = winningIndices(businesses.map((b) => b.yearsInBusiness));
  const certWinners = winningIndices(businesses.map((b) => (b.certifications.length > 0 ? b.certifications.length : null)));
  const prices = businesses.map((b) => priceRangeFor(b));
  const priceWinners = winningIndices(
    prices.map((p) => p.sortValue),
    true
  );

  return (
    <div className="hidden w-full overflow-x-auto rounded-lg border border-border md:block">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/50">
            <th className="w-40 px-4 py-4 text-left align-bottom font-medium text-text-secondary">&nbsp;</th>
            {businesses.map((b) => (
              <th key={b.id} className="px-4 py-4">
                <BusinessHeaderCell business={b} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-border">
            <td className="px-4 py-3 font-medium text-text-secondary">Rating</td>
            {businesses.map((b, i) => (
              <td key={b.id} className={`px-4 py-3 text-center ${ratingWinners.has(i) ? WINNER_CLASS : 'text-foreground'}`}>
                {b.avgRating != null ? (
                  <span className="inline-flex items-center gap-1">
                    <Star className="size-3.5" fill="currentColor" strokeWidth={0} />
                    {b.avgRating.toFixed(1)}
                  </span>
                ) : (
                  '—'
                )}
              </td>
            ))}
          </tr>
          <tr className="border-b border-border">
            <td className="px-4 py-3 font-medium text-text-secondary">Reviews</td>
            {businesses.map((b) => (
              <td key={b.id} className="px-4 py-3 text-center text-foreground">
                {b.reviewCount.toLocaleString()}
              </td>
            ))}
          </tr>
          <tr className="border-b border-border">
            <td className="px-4 py-3 font-medium text-text-secondary">Years in business</td>
            {businesses.map((b, i) => (
              <td key={b.id} className={`px-4 py-3 text-center ${yearsWinners.has(i) ? WINNER_CLASS : 'text-foreground'}`}>
                {b.yearsInBusiness != null ? `${b.yearsInBusiness} yr${b.yearsInBusiness === 1 ? '' : 's'}` : '—'}
              </td>
            ))}
          </tr>
          <tr className="border-b border-border">
            <td className="px-4 py-3 font-medium text-text-secondary">Supplier types</td>
            {businesses.map((b) => (
              <td key={b.id} className="px-4 py-3 text-center text-foreground">
                {b.supplierTypes.length > 0 ? b.supplierTypes.map((t) => SUPPLIER_TYPE_LABELS[t]).join(', ') : '—'}
              </td>
            ))}
          </tr>
          <tr className="border-b border-border align-top">
            <td className="px-4 py-3 font-medium text-text-secondary">Certifications</td>
            {businesses.map((b, i) => (
              <td key={b.id} className={`px-4 py-3 ${certWinners.has(i) ? WINNER_CLASS : 'text-foreground'}`}>
                {b.certifications.length > 0 ? (
                  <ul className="flex flex-col gap-1 text-left">
                    {b.certifications.map((c) => (
                      <li key={c.id} className="flex items-start gap-1.5">
                        <Award className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.75} />
                        <span>
                          {c.name}
                          {c.issuer ? ` — ${c.issuer}` : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className="block text-center">—</span>
                )}
              </td>
            ))}
          </tr>
          <tr className="border-b border-border align-top">
            <td className="px-4 py-3 font-medium text-text-secondary">Key products</td>
            {businesses.map((b) => (
              <td key={b.id} className="px-4 py-3 text-foreground">
                {b.keyProducts.length > 0 ? (
                  <ul className="flex flex-col gap-1 text-left">
                    {b.keyProducts.map((p) => (
                      <li key={p.id} className="flex items-start gap-1.5">
                        <Package className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.75} />
                        <span>
                          {p.name} — {p.currency} {Number(p.unitPrice).toLocaleString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className="block text-center">—</span>
                )}
              </td>
            ))}
          </tr>
          <tr className="border-b border-border">
            {/* No single stored "business price" field exists (see this
                file's own `priceRangeFor` comment) -- this row is derived
                from the same `keyProducts` sample listed above. */}
            <td className="px-4 py-3 font-medium text-text-secondary">Price range</td>
            {businesses.map((b, i) => (
              <td key={b.id} className={`px-4 py-3 text-center ${priceWinners.has(i) ? WINNER_CLASS : 'text-foreground'}`}>
                {prices[i].label}
              </td>
            ))}
          </tr>
          <tr>
            <td className="px-4 py-3 font-medium text-text-secondary">Contact</td>
            {businesses.map((b) => (
              <td key={b.id} className="px-4 py-3 text-center text-foreground">
                {b.contactInfoVisible ? (
                  b.phone ? (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="size-3.5" />
                      {b.phone}
                    </span>
                  ) : (
                    '—'
                  )
                ) : (
                  <Link href={`/business-directory/${b.id}`} className="inline-flex min-h-11 items-center text-gold hover:underline">
                    Sign in to view
                  </Link>
                )}
              </td>
            ))}
          </tr>
          <tr>
            {/* `website` stays ungated for every caller, same posture
                `toDetail`/`getContactInfo` already establish -- shown
                here (unlike phone/email above) regardless of
                `contactInfoVisible`, so this row's own contrast with
                the gated Contact row above is visible in the real UI. */}
            <td className="px-4 py-3 font-medium text-text-secondary">Website</td>
            {businesses.map((b) => (
              <td key={b.id} className="px-4 py-3 text-center text-foreground">
                {b.website ? (
                  <a href={b.website} target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">
                    Visit site
                  </a>
                ) : (
                  '—'
                )}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

// Mobile -- one full card per business in `CardCarousel` (this app's own
// existing plain-CSS scroll-snap swipe row, per task 2's own explicit
// "no carousel/swipe JS library" instruction — reused, not reinvented).
function BusinessComparisonCards({ businesses }: { businesses: ComparisonBusiness[] }) {
  const ratingWinners = winningIndices(businesses.map((b) => b.avgRating));
  const yearsWinners = winningIndices(businesses.map((b) => b.yearsInBusiness));
  const certWinners = winningIndices(businesses.map((b) => (b.certifications.length > 0 ? b.certifications.length : null)));
  const prices = businesses.map((b) => priceRangeFor(b));
  const priceWinners = winningIndices(
    prices.map((p) => p.sortValue),
    true
  );

  return (
    <div className="md:hidden">
      <CardCarousel>
        {businesses.map((b, i) => (
          <div key={b.id} className="w-[85vw] shrink-0 snap-start rounded-lg border border-border bg-card p-5">
            <BusinessHeaderCell business={b} />

            <dl className="mt-4 flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-text-secondary">Rating</dt>
                <dd className={ratingWinners.has(i) ? WINNER_CLASS : 'text-foreground'}>
                  {b.avgRating != null ? `${b.avgRating.toFixed(1)}★ (${b.reviewCount})` : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-text-secondary">Years in business</dt>
                <dd className={yearsWinners.has(i) ? WINNER_CLASS : 'text-foreground'}>
                  {b.yearsInBusiness != null ? `${b.yearsInBusiness} yr${b.yearsInBusiness === 1 ? '' : 's'}` : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-text-secondary">Supplier types</dt>
                <dd className="text-right text-foreground">{b.supplierTypes.length > 0 ? b.supplierTypes.map((t) => SUPPLIER_TYPE_LABELS[t]).join(', ') : '—'}</dd>
              </div>
              <div>
                <dt className={`mb-1 ${certWinners.has(i) ? WINNER_CLASS : 'text-text-secondary'}`}>
                  Certifications ({b.certifications.length})
                </dt>
                <dd>
                  {b.certifications.length > 0 ? (
                    <ul className="flex flex-col gap-1 text-foreground">
                      {b.certifications.map((c) => (
                        <li key={c.id} className="flex items-start gap-1.5">
                          <Award className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.75} />
                          <span>
                            {c.name}
                            {c.issuer ? ` — ${c.issuer}` : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              <div>
                <dt className="mb-1 text-text-secondary">Key products</dt>
                <dd>
                  {b.keyProducts.length > 0 ? (
                    <ul className="flex flex-col gap-1 text-foreground">
                      {b.keyProducts.map((p) => (
                        <li key={p.id} className="flex items-start gap-1.5">
                          <Package className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.75} />
                          <span>
                            {p.name} — {p.currency} {Number(p.unitPrice).toLocaleString()}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-text-secondary">Price range</dt>
                <dd className={priceWinners.has(i) ? WINNER_CLASS : 'text-foreground'}>{prices[i].label}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-text-secondary">Contact</dt>
                <dd className="text-foreground">
                  {b.contactInfoVisible ? (
                    b.phone ? (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="size-3.5" />
                        {b.phone}
                      </span>
                    ) : (
                      '—'
                    )
                  ) : (
                    <Link href={`/business-directory/${b.id}`} className="inline-flex min-h-11 items-center text-gold hover:underline">
                      Sign in to view
                    </Link>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-text-secondary">Website</dt>
                <dd>
                  {b.website ? (
                    <a href={b.website} target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">
                      Visit site
                    </a>
                  ) : (
                    <span className="text-foreground">—</span>
                  )}
                </dd>
              </div>
            </dl>
          </div>
        ))}
      </CardCarousel>
    </div>
  );
}

export function BusinessComparisonView({ businesses }: { businesses: ComparisonBusiness[] }) {
  return (
    <div className="flex flex-col gap-4">
      <BusinessComparisonTable businesses={businesses} />
      <BusinessComparisonCards businesses={businesses} />
    </div>
  );
}
