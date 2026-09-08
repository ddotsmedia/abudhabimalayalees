'use client';

import { useState } from 'react';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { BadgeIcon } from '@/components/profile/badge-icon';

const TIER_RING: Record<string, string> = {
  bronze: 'ring-amber-700/40 bg-amber-700/10 text-amber-800',
  silver: 'ring-slate-400/50 bg-slate-400/10 text-slate-600',
  gold: 'ring-gold/60 bg-gold/10 text-gold',
  platinum: 'ring-violet-500/40 bg-violet-500/10 text-violet-600',
};

export type EarnedBadgeData = { id: string; name: string; description: string; icon: string; tier: string; earnedAt: string | Date };

// Profile Enhancement Phase 2.6 task 5 — "/profile/[handle] shows
// earned badges as icons with tooltips" (reconciled to /directory/[id],
// same "/profile/[handle] redirects there" pattern every prior phase in
// this track already established). Tap-to-toggle, not hover-only —
// same mobile-first fix Business Directory Phase 8.3's own
// CredentialTooltip already established for this exact primitive
// (plain hover doesn't work on touch devices).
function EarnedBadgeTooltip({ badge }: { badge: EarnedBadgeData }) {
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
        className={`flex size-9 items-center justify-center rounded-full ring-2 ${TIER_RING[badge.tier] ?? TIER_RING.bronze}`}
      >
        <BadgeIcon icon={badge.icon} className="size-4" />
      </TooltipTrigger>
      <TooltipContent>
        <p className="font-semibold">{badge.name}</p>
        <p className="text-text-secondary">{badge.description}</p>
      </TooltipContent>
    </Tooltip>
  );
}

export function EarnedBadges({ badges }: { badges: EarnedBadgeData[] }) {
  if (badges.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {badges.map((badge) => (
        <EarnedBadgeTooltip key={badge.id} badge={badge} />
      ))}
    </div>
  );
}
