'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { StarRow } from '@/components/classifieds/classified-rating';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { REVIEW_BADGE_INFO } from '@/lib/review-badge-labels';
import type { ReviewBadge } from '@/server/db/schema/businesses';

// Business Directory Phase 1.3 task 3 — "clickable → tooltip explains
// criteria." Base UI's Tooltip is hover/focus-triggered by default,
// which doesn't map to touch devices (this app is mobile-first) — each
// badge controls its own `open` state instead, toggled on click/tap, so
// tapping is what actually opens/closes the explanation regardless of
// whatever hover behavior the primitive also provides for desktop.
function BadgeChip({ badge, size }: { badge: ReviewBadge; size: 'sm' | 'md' }) {
  const [open, setOpen] = useState(false);
  const info = REVIEW_BADGE_INFO[badge.type];

  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={
          size === 'sm'
            ? 'flex items-center gap-0.5 rounded-full bg-gold/15 px-1.5 py-0.5 text-[10px] font-medium text-gold-text'
            : 'flex items-center gap-1 rounded-full bg-gold/15 px-2.5 py-1 text-xs font-semibold text-gold-text'
        }
      >
        <span aria-hidden>{info.emoji}</span>
        {info.label}
      </TooltipTrigger>
      <TooltipContent>
        <p className="font-medium text-foreground">
          {info.emoji} {info.label}
        </p>
        <p className="mt-0.5 text-text-secondary">{info.criteria}</p>
        <p className="mt-1 text-[10px] text-text-secondary">Since {new Date(badge.achievedAt).toLocaleDateString('en-GB')}</p>
      </TooltipContent>
    </Tooltip>
  );
}

// Task 4 — small icons on directory listing cards.
export function ReviewBadgeIcons({ badges }: { badges: ReviewBadge[] }) {
  if (badges.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center justify-center gap-1">
      {badges.map((b) => (
        <BadgeChip key={b.type} badge={b} size="sm" />
      ))}
    </div>
  );
}

// Task 3 — "/business-directory/[id] shows badges above rating."
export function BusinessRatingAndBadges({ businessId, badges }: { businessId: string; badges: ReviewBadge[] }) {
  const { data: summary } = trpc.businesses.getRatingSummary.useQuery({ businessId });

  return (
    <div className="flex flex-col items-center gap-2">
      {badges.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {badges.map((b) => (
            <BadgeChip key={b.type} badge={b} size="md" />
          ))}
        </div>
      )}
      <div className="flex items-center gap-2">
        <StarRow value={Math.round(summary?.avgRating ?? 0)} />
        {summary?.avgRating != null ? (
          <span className="text-sm text-text-secondary">
            {summary.avgRating.toFixed(1)} ({summary.reviewCount} review{summary.reviewCount === 1 ? '' : 's'})
          </span>
        ) : (
          <span className="text-sm text-text-secondary">No reviews yet</span>
        )}
      </div>
    </div>
  );
}
