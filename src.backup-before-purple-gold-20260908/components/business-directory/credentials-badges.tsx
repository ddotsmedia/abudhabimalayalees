'use client';

import { useState, type ReactNode } from 'react';
import { Award, Calendar, Package, ShieldCheck, Star, Users, type LucideIcon } from 'lucide-react';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import type { BUSINESS_VERIFICATION_LEVEL_VALUES } from '@/server/db/schema/enums';

// Business Directory Phase 8.3 task 2 — the exact shape
// `businesses.getCredentialsSummary` returns. Also doubles as the shape
// of the credential-bearing subset of `businesses.list`'s own row
// (that procedure's row has these same field names plus a lot more it
// doesn't need here) — one type covers both call sites since the
// values mean the same thing either way.
export type CredentialsSummaryData = {
  foundedYear: number | null;
  employeeCount: number | null;
  certificationCount: number;
  verificationLevel: (typeof BUSINESS_VERIFICATION_LEVEL_VALUES)[number];
  avgRating: number | null;
  reviewCount: number;
  productCount: number;
};

// `list`'s own row shape carries every one of these fields directly (no
// second per-card query — see businesses.ts's own comment on the new
// aggregates), but a couple of discovery-carousel call sites
// (business-discovery-sections.tsx) still return a leaner row shape
// this phase didn't touch. Every field is optional here so those
// callers can keep passing a partial object and simply get no
// credential chips rendered, rather than a type error.
export type PartialCredentialsSummaryData = Partial<CredentialsSummaryData>;

const TIER_LABELS: Record<Exclude<CredentialsSummaryData['verificationLevel'], 'unverified'>, string> = {
  basic: 'Basic',
  advanced: 'Advanced',
  premium: 'Premium',
};

type CredentialItem = {
  key: string;
  icon: LucideIcon;
  label: string;
  detail: string;
};

// Shared by both the compact card-grid chips and the detail page's
// more prominent credential-card grid below — one source of truth for
// which credentials actually have real data and what their expand-on-
// click detail text says (task's own verify example: "Est. 2010 (12
// years in business)"). Every credential is omitted entirely (not
// rendered as 0/blank) when its underlying data doesn't exist —
// task 1's own "(if provided)" on employee count, generalized here to
// every credential per this phase's reconciliation notes: a business
// with no reviews yet shouldn't show a "0 reviews" chip any more than
// one with no employee count set should show "0 employees." "Years in
// business" is derived here from `foundedYear`, never read from a
// stored field, so it can never drift out of sync across a year
// boundary.
function buildCredentialItems(data: PartialCredentialsSummaryData): CredentialItem[] {
  const items: CredentialItem[] = [];
  const currentYear = new Date().getFullYear();

  if (data.foundedYear != null) {
    const years = currentYear - data.foundedYear;
    items.push({
      key: 'founded',
      icon: Calendar,
      label: `Est. ${data.foundedYear}`,
      detail: years >= 0 ? `${years} year${years === 1 ? '' : 's'} in business` : `Founded in ${data.foundedYear}`,
    });
  }

  if (data.certificationCount != null && data.certificationCount > 0) {
    items.push({
      key: 'certifications',
      icon: Award,
      label: `${data.certificationCount} Certification${data.certificationCount === 1 ? '' : 's'}`,
      detail: `This business has uploaded ${data.certificationCount} certification${data.certificationCount === 1 ? '' : 's'}.`,
    });
  }

  if (data.verificationLevel && data.verificationLevel !== 'unverified') {
    const level = data.verificationLevel;
    items.push({
      key: 'verification',
      icon: ShieldCheck,
      label: `Verified — ${TIER_LABELS[level]}`,
      detail: `This business has reached the ${TIER_LABELS[level]} verification tier.`,
    });
  }

  if (data.reviewCount != null && data.reviewCount > 0) {
    const avg = data.avgRating ?? 0;
    items.push({
      key: 'reviews',
      icon: Star,
      label: `${avg.toFixed(1)}★ (${data.reviewCount} review${data.reviewCount === 1 ? '' : 's'})`,
      detail: `Average rating of ${avg.toFixed(1)} out of 5, from ${data.reviewCount} approved review${data.reviewCount === 1 ? '' : 's'}.`,
    });
  }

  if (data.productCount != null && data.productCount > 0) {
    items.push({
      key: 'products',
      icon: Package,
      label: `${data.productCount} Product${data.productCount === 1 ? '' : 's'}`,
      detail: `${data.productCount} active product${data.productCount === 1 ? '' : 's'}/service${data.productCount === 1 ? '' : 's'} listed.`,
    });
  }

  if (data.employeeCount != null) {
    items.push({
      key: 'employees',
      icon: Users,
      label: `${data.employeeCount} Employee${data.employeeCount === 1 ? '' : 's'}`,
      detail: `${data.employeeCount} employee${data.employeeCount === 1 ? '' : 's'} reported by the business.`,
    });
  }

  return items;
}

// Click-to-expand wrapper, same "tap toggles the tooltip's own open
// state" pattern as review-badges.tsx's own BadgeChip — Base UI's
// Tooltip is hover/focus-triggered by default, which doesn't map to
// touch devices on this mobile-first app. `children` is the trigger's
// own visual content, which differs between the compact chip and the
// detail page's larger tile below — only the expand behavior and the
// detail text are shared.
function CredentialTooltip({ item, triggerClassName, children }: { item: CredentialItem; triggerClassName: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        className={triggerClassName}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>
        <p className="text-text-secondary">{item.detail}</p>
      </TooltipContent>
    </Tooltip>
  );
}

// Task 3 — "business card/grid view on /business-directory shows
// credential badges." Compact chip row for `BusinessCard`. Deliberately
// still click-to-expand (just smaller) rather than a plain
// non-interactive span — `ReviewBadgeIcons` right next to it on the
// same card already establishes that small badges on a card are still
// tappable for more detail, and `e.stopPropagation()` above keeps a tap
// on a chip from also triggering the card's own outer `<Link>`
// navigation.
export function CredentialsBadgesCompact({ data }: { data: PartialCredentialsSummaryData }) {
  const items = buildCredentialItems(data);
  if (items.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center justify-center gap-1">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <CredentialTooltip
            key={item.key}
            item={item}
            triggerClassName="flex items-center gap-0.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-foreground"
          >
            <Icon className="size-3" strokeWidth={1.75} />
            {item.label}
          </CredentialTooltip>
        );
      })}
    </div>
  );
}

// Task 3 — "/business-directory/[id] detail page shows credentials
// section prominently (grid of credential cards)." A distinct,
// larger-format tile grid (icon up top, label below, one tile per
// credential) rather than the same chips just scaled up, so it reads as
// its own prominent section on the profile — each tile is still the
// click-to-expand trigger itself.
export function CredentialsCardGrid({ data }: { data: PartialCredentialsSummaryData }) {
  const items = buildCredentialItems(data);
  if (items.length === 0) return null;
  return (
    <div className="flex w-full flex-col gap-3 rounded-lg border border-border bg-card p-6">
      <h2 className="font-heading text-base font-semibold text-foreground">Credentials</h2>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <CredentialTooltip
              key={item.key}
              item={item}
              triggerClassName="flex flex-col items-center gap-1.5 rounded-lg border border-border bg-background p-3 text-center transition-colors hover:bg-gold/5"
            >
              <Icon className="size-5 text-gold" strokeWidth={1.75} />
              <span className="text-xs font-semibold text-foreground">{item.label}</span>
            </CredentialTooltip>
          );
        })}
      </div>
    </div>
  );
}
