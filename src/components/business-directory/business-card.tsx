import { memo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Banknote,
  BookOpen,
  Building2,
  Car,
  GraduationCap,
  Keyboard,
  MapPin,
  Plane,
  Scissors,
  ShoppingBag,
  ShoppingBasket,
  Soup,
  Star,
  Stethoscope,
  Store,
  Utensils,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import WishlistButton from '@/components/business/wishlist';
import { ReviewBadgeIcons } from '@/components/business-directory/review-badges';
import { CredentialsBadgesCompact, type PartialCredentialsSummaryData } from '@/components/business-directory/credentials-badges';
import type { ReviewBadge } from '@/server/db/schema/businesses';

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  restaurant: Utensils,
  grocery: ShoppingBasket,
  medical: Stethoscope,
  travel: Plane,
  catering: Soup,
  typing: Keyboard,
  salon: Scissors,
  retail: ShoppingBag,
  services: Wrench,
  education: GraduationCap,
  realestate: Building2,
  automotive: Car,
  finance: Banknote,
  other: Store,
};

export const CATEGORY_VALUES = [
  'restaurant',
  'grocery',
  'medical',
  'travel',
  'catering',
  'typing',
  'salon',
  'retail',
  'services',
  'education',
  'realestate',
  'automotive',
  'finance',
  'other',
] as const;

export const CATEGORY_LABELS: Record<string, string> = {
  restaurant: 'Restaurants',
  grocery: 'Grocery',
  medical: 'Medical',
  travel: 'Travel',
  catering: 'Catering',
  typing: 'Typing',
  salon: 'Salon & Beauty',
  retail: 'Retail',
  services: 'Services',
  education: 'Education',
  realestate: 'Real Estate',
  automotive: 'Automotive',
  finance: 'Finance',
  other: 'Other',
};

type BusinessCardData = PartialCredentialsSummaryData & {
  id: string;
  name: string;
  logoUrl: string | null;
  logoAltText?: string | null;
  category: string;
  area: string | null;
  isFeatured: boolean;
  reviewBadges?: ReviewBadge[];
  caseStudyCount?: number;
};

// Business Directory Phase 1.4 task 4 — the case-study count is its own
// link to a *different* page (`.../case-studies`), not the business
// profile itself, so the whole card can no longer be one outer `<Link>`
// (Next.js `Link` renders a real `<a>`, and nesting one inside another
// is invalid HTML) — restructured to a plain `Card` with the profile
// link wrapping the main content and the count badge as a sibling link.
//
// Business Directory Phase 12.1 task 5 -- `featuredRibbon` is a caller-
// supplied flag, not derived from `business.isFeatured` (the existing,
// unrelated permanent admin toggle -- see featured-businesses.ts's own
// header comment on the two being genuinely distinct concepts). Only
// the new "Featured Suppliers" carousel and "Featured in [Category]"
// banner pass `featuredRibbon`, since every card they render is, by
// construction, a currently-active `featured_businesses` campaign --
// no per-card lookup needed anywhere else this component is used.
// SEO Phase 7.9 -- BusinessCard is rendered up to 12 times per page (`PAGE_SIZE
// = 12` in the matching router) inside a browser component whose own
// raw search-input state (see the file this card is imported into)
// re-renders on every keystroke, before the 300ms debounce ever commits
// a new query. `BusinessCard` takes only a plain data prop (no function
// props from its parent to go stale), so `memo` is a safe, real win
// here -- not a blanket "wrap everything" pass.
// `index` (optional — omitted call sites just skip the stagger, same as
// `featuredRibbon`) drives a small per-position entrance delay via
// tw-animate-css's own `animate-in`/`fade-in`/`slide-in-from-bottom-2`
// utilities (already imported/used elsewhere in this app, no new
// keyframes) — Animations & Real-time Phase 1's "list/card entrance
// (stagger)." Capped at 8 steps so a 12-per-page grid doesn't end with
// a visibly-longer tail delay than the animation itself.
function BusinessCardImpl({ business, featuredRibbon, index }: { business: BusinessCardData; featuredRibbon?: boolean; index?: number }) {
  const Icon = CATEGORY_ICONS[business.category] ?? Store;
  const style = index !== undefined ? { animationDelay: `${Math.min(index, 8) * 40}ms` } : undefined;

  return (
    <Card
      style={style}
      className="relative overflow-hidden rounded-lg shadow-sm ring-border transition-transform animate-in fade-in slide-in-from-bottom-2 fill-mode-backwards duration-300 hover:-translate-y-0.5 hover:shadow-md">
      {featuredRibbon && (
        <span className="absolute top-0 left-0 z-10 rounded-br-lg bg-gold px-2 py-0.5 text-[10px] font-semibold tracking-wide text-gold-foreground uppercase">
          Featured
        </span>
      )}
      <WishlistButton id={business.id} name={business.name} variant="overlay" />
      <Link href={`/business-directory/${business.id}`}>
        <CardContent className="flex flex-col items-center gap-3 py-6 text-center">
          <div className="relative">
            <div className="relative flex size-16 items-center justify-center overflow-hidden rounded-full bg-gold/10 text-gold">
              {/* SEO Phase 5.2 task 2 -- "[Business Name] - [Service/Product
                  Description]" alt format. */}
              {business.logoUrl ? (
                <Image src={business.logoUrl} alt={business.logoAltText || `${business.name} - Logo`} fill sizes="64px" className="object-cover" />
              ) : (
                <Icon className="size-7" strokeWidth={1.75} />
              )}
            </div>
            {business.isFeatured && (
              <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-gold text-gold-foreground">
                <Star className="size-3" fill="currentColor" strokeWidth={0} />
              </span>
            )}
          </div>
          <div>
            {/* SEO Phase 5.1 -- business name is real content, not decoration;
                same "card grid = sibling h2 entries" treatment as member/
                classified cards. */}
            <h2 className="font-heading text-base font-semibold text-gold-foreground">{business.name}</h2>
            <p className="text-sm text-text-secondary">
              {CATEGORY_LABELS[business.category] ?? business.category}
            </p>
          </div>
          {business.reviewBadges && business.reviewBadges.length > 0 && <ReviewBadgeIcons badges={business.reviewBadges} />}
          {/* Business Directory Phase 8.3 task 3 -- "quick glance"
              credential chips (Est. year, N Certifications, rating,
              N Products, N Employees). `list`'s own row already carries
              every field this needs (see businesses.ts's own comment on
              the new joined aggregates) -- no second query per card. */}
          <CredentialsBadgesCompact data={business} />
          {business.area && (
            <span className="flex items-center gap-1 text-xs text-text-secondary">
              <MapPin className="size-3.5" />
              {business.area}
            </span>
          )}
        </CardContent>
      </Link>
      {!!business.caseStudyCount && business.caseStudyCount > 0 && (
        <Link
          href={`/business-directory/${business.id}/case-studies`}
          className="flex items-center justify-center gap-1 border-t border-border bg-gold/5 py-2 text-xs font-medium text-gold hover:bg-gold/10"
        >
          <BookOpen className="size-3.5" />
          {business.caseStudyCount} Case Stud{business.caseStudyCount === 1 ? 'y' : 'ies'}
        </Link>
      )}
    </Card>
  );
}

export const BusinessCard = memo(BusinessCardImpl);
