'use client';

import Link from 'next/link';
import Image from 'next/image';
import {
  Accessibility,
  Award,
  Baby,
  BadgeCheck,
  Bike,
  ChefHat,
  Clock,
  Compass,
  Heart,
  Leaf,
  MapPin,
  Moon,
  PartyPopper,
  PawPrint,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sprout,
  Store,
  TrendingUp,
  TreePine,
  Users,
  UtensilsCrossed,
  WheatOff,
  Wifi,
  Wine,
  type LucideIcon,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { StarRow } from '@/components/classifieds/classified-rating';
import { CATEGORY_ICONS, CATEGORY_LABELS } from '@/components/business-directory/business-card';
import { AMENITY_LABELS, type Amenity } from '@/lib/business-amenities';
import type { HoursStatus } from '@/lib/business-hours';
import { formatTime12h } from '@/lib/business-hours';
import type { ReviewBadge } from '@/server/db/schema/businesses';

// Advanced Business Directory Listing Page — task's own literal "Primary:
// Teal #0EA5A5" scoped ONLY to this page's own components (user's own
// explicit call: keep the rest of the site's real gold brand, use teal
// here). A plain hex constant rather than a new CSS var / Tailwind
// theme color, precisely so it stays contained to this one file and its
// siblings (advanced-search-browser.tsx, business-directory-map.tsx)
// instead of leaking into the global design system.
export const TEAL = '#0EA5A5';

const AMENITY_ICONS: Record<Amenity, LucideIcon> = {
  wifi: Wifi,
  parking: MapPin,
  delivery: Bike,
  dine_in: UtensilsCrossed,
  takeout: ShoppingBag,
  outdoor_seating: TreePine,
  alcohol: Wine,
  // Business Registration Steps 5-7 — icons for the 14 new grouped
  // amenity values (see `business-amenities.ts`'s own `AMENITY_GROUPS`).
  handicap_access: Accessibility,
  catering: ChefHat,
  private_events: PartyPopper,
  vegan: Leaf,
  halal_food: Moon,
  organic_food: Sprout,
  gluten_free: WheatOff,
  women_only: Users,
  prayer_room: Compass,
  childcare: Baby,
  pet_friendly: PawPrint,
  iso_certified: Award,
  organic_certified: BadgeCheck,
  halal_certified: ShieldCheck,
};

export type AdvancedBusinessCardData = {
  id: string;
  name: string;
  logoUrl: string | null;
  category: string;
  area: string | null;
  emirate: string;
  isFeatured: boolean;
  reviewBadges?: ReviewBadge[] | null;
  verificationLevel: string;
  avgRating: number | null;
  reviewCount: number;
  amenities?: string[] | null;
  isNew?: boolean;
  isTrending?: boolean;
  hoursStatus?: HoursStatus;
  isFavorited?: boolean;
  priceRangeLabel?: string | null;
};

function HoursStatusLine({ status }: { status: HoursStatus }) {
  if (status.kind === 'unknown') return null;
  if (status.kind === 'open') {
    return (
      <span className="flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
        <Clock className="size-3.5" />
        Open now{status.closesAt ? ` • Closes ${formatTime12h(status.closesAt)}` : ''}
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1 text-xs text-text-secondary">
      <Clock className="size-3.5" />
      Closed{status.opensAt ? ` • Opens ${formatTime12h(status.opensAt)}` : ''}
    </span>
  );
}

// Task's own rich card spec: logo, name, category, area, star rating +
// review count, price-range indicator, amenity icons, open/closed
// status, verified badge, Save-to-favorites heart, and (in compare mode)
// a selection checkbox — all in one card, replacing the plain
// `BusinessCard` (business-card.tsx) for this page only. That simpler
// card stays untouched and keeps serving the main `/business-directory`
// grid and every carousel/featured-section call site — this is a
// sibling, not a replacement.
export function AdvancedBusinessCard({
  business,
  onToggleFavorite,
  favoritePending,
  compareMode,
  isSelected,
  onToggleCompare,
  compareDisabled,
}: {
  business: AdvancedBusinessCardData;
  onToggleFavorite?: (id: string) => void;
  favoritePending?: boolean;
  compareMode?: boolean;
  isSelected?: boolean;
  onToggleCompare?: (id: string) => void;
  compareDisabled?: boolean;
}) {
  const Icon = CATEGORY_ICONS[business.category] ?? Store;
  const amenities = (business.amenities ?? []) as Amenity[];

  return (
    <Card className="relative flex flex-col overflow-hidden rounded-lg shadow-sm ring-border transition-transform hover:-translate-y-0.5 hover:shadow-md">
      <div className="absolute top-2 left-2 z-10 flex flex-wrap gap-1">
        {business.isFeatured && (
          <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-white" style={{ backgroundColor: TEAL }}>
            Featured
          </span>
        )}
        {business.isNew && <span className="rounded-full bg-foreground px-2 py-0.5 text-[10px] font-semibold text-background">New</span>}
        {business.isTrending && (
          <span className="flex items-center gap-0.5 rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-semibold text-white">
            <TrendingUp className="size-2.5" />
            Trending
          </span>
        )}
      </div>

      {compareMode && onToggleCompare && (
        <label className="absolute top-2 right-2 z-10 flex size-6 cursor-pointer items-center justify-center rounded-md bg-card/90 shadow-sm">
          <Checkbox
            checked={!!isSelected}
            disabled={!isSelected && compareDisabled}
            onCheckedChange={() => onToggleCompare(business.id)}
            className="data-checked:border-[var(--adm-teal)] data-checked:bg-[var(--adm-teal)]"
            style={{ ['--adm-teal' as string]: TEAL }}
          />
        </label>
      )}
      {!compareMode && onToggleFavorite && (
        <button
          type="button"
          aria-label={business.isFavorited ? 'Remove from favorites' : 'Save to favorites'}
          disabled={favoritePending}
          onClick={(e) => {
            e.preventDefault();
            onToggleFavorite(business.id);
          }}
          className="absolute top-2 right-2 z-10 flex size-7 items-center justify-center rounded-full bg-card/90 shadow-sm disabled:opacity-50"
        >
          <Heart
            className="size-3.5"
            style={business.isFavorited ? { color: TEAL, fill: TEAL } : undefined}
            strokeWidth={1.75}
          />
        </button>
      )}

      <Link href={`/business-directory/${business.id}`} className="flex flex-1 flex-col">
        <CardContent className="flex flex-1 flex-col items-center gap-2 py-6 text-center">
          <div className="relative flex size-16 items-center justify-center overflow-hidden rounded-full" style={{ backgroundColor: `${TEAL}1A`, color: TEAL }}>
            {business.logoUrl ? (
              <Image src={business.logoUrl} alt={`${business.name} - Logo`} fill sizes="64px" className="object-cover" />
            ) : (
              <Icon className="size-7" strokeWidth={1.75} />
            )}
          </div>

          <div>
            <h2 className="font-heading text-base font-semibold text-foreground">{business.name}</h2>
            <p className="text-sm text-text-secondary">{CATEGORY_LABELS[business.category] ?? business.category}</p>
          </div>

          {business.verificationLevel !== 'unverified' && (
            <span className="flex items-center gap-1 text-xs font-medium" style={{ color: TEAL }}>
              <BadgeCheck className="size-3.5" />
              Verified
            </span>
          )}

          <div className="flex items-center gap-1.5">
            <StarRow value={Math.round(business.avgRating ?? 0)} size="size-3.5" />
            {business.reviewCount > 0 ? (
              <span className="text-xs text-text-secondary">
                {(business.avgRating ?? 0).toFixed(1)} ({business.reviewCount})
              </span>
            ) : (
              <span className="text-xs text-text-secondary">No reviews</span>
            )}
            {business.priceRangeLabel && <span className="text-xs font-semibold text-text-secondary">&middot; {business.priceRangeLabel}</span>}
          </div>

          {business.hoursStatus && <HoursStatusLine status={business.hoursStatus} />}

          {amenities.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {amenities.slice(0, 4).map((a) => {
                const AmenityIcon = AMENITY_ICONS[a];
                if (!AmenityIcon) return null;
                return (
                  <span key={a} title={AMENITY_LABELS[a]} className="flex items-center gap-0.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-foreground">
                    <AmenityIcon className="size-3" strokeWidth={1.75} />
                  </span>
                );
              })}
            </div>
          )}

          {business.reviewBadges && business.reviewBadges.length > 0 && (
            <span className="flex items-center gap-1 text-[10px] text-text-secondary">
              <Sparkles className="size-3" />
              {business.reviewBadges.length} review badge{business.reviewBadges.length === 1 ? '' : 's'}
            </span>
          )}

          {business.area && (
            <span className="mt-auto flex items-center gap-1 text-xs text-text-secondary">
              <MapPin className="size-3.5" />
              {business.area}, {business.emirate}
            </span>
          )}
        </CardContent>
      </Link>
    </Card>
  );
}
