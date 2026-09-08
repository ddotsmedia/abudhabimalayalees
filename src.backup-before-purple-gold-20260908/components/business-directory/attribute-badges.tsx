'use client';

import { Heart, Users, Leaf, Trophy, type LucideIcon } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import type { BUSINESS_ATTRIBUTE_BADGE_VALUES } from '@/server/db/schema/enums';

type AttributeBadgeType = (typeof BUSINESS_ATTRIBUTE_BADGE_VALUES)[number];

// FEATURE: Verification System + Digital Badges — deliberately raw
// Tailwind palette pills like certifications-grid.tsx's own
// CERTIFICATE_CATEGORY_STYLES, not the gold token: these are self-
// declared/admin-verified identity and recognition attributes, a
// different signal category from the gold-owned trust/verification
// tier (VerificationTierBadge) right next to this on the detail page.
const BADGE_META: Record<AttributeBadgeType, { label: string; icon: LucideIcon; className: string }> = {
  woman_owned: { label: 'Woman-Owned', icon: Heart, className: 'bg-pink-500/10 text-pink-700' },
  minority_owned: { label: 'Minority-Owned', icon: Users, className: 'bg-purple-500/10 text-purple-700' },
  eco_friendly: { label: 'Eco-Friendly', icon: Leaf, className: 'bg-green-500/10 text-green-700' },
  award_winner: { label: 'Award Winner', icon: Trophy, className: 'bg-amber-500/10 text-amber-700' },
};

export function AttributeBadges({ businessId }: { businessId: string }) {
  const { data } = trpc.businesses.getAttributeBadges.useQuery({ businessId });

  if (!data || data.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {data.map(({ badgeType }) => {
        const meta = BADGE_META[badgeType];
        const Icon = meta.icon;
        return (
          <span key={badgeType} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${meta.className}`}>
            <Icon className="size-3.5" strokeWidth={1.75} />
            {meta.label}
          </span>
        );
      })}
    </div>
  );
}
