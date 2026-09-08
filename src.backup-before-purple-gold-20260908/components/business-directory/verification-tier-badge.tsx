import { Star } from 'lucide-react';
import type { BUSINESS_VERIFICATION_LEVEL_VALUES } from '@/server/db/schema/enums';

type VerificationLevel = (typeof BUSINESS_VERIFICATION_LEVEL_VALUES)[number];

// Business Directory Phase 8.1 task 4 — "/business-directory/[id] shows
// prominent verification badge (gold star + 'Verified Supplier' text)
// based on tier." A plain presentational component, not a data-fetching
// one — the business detail page already has `verificationLevel` on the
// full `getById` row it fetches (this table's own `select()`, no second
// query needed), so this just renders it. Distinct from
// `VerificationBadges` (Registration Phase 4.1's email/phone/linkedin/
// license/business pill row) on purpose — that row is itemized proof
// points, this is the single trust-tier headline the brief asks for.
const TIER_LABELS: Record<Exclude<VerificationLevel, 'unverified'>, string> = {
  basic: 'Basic',
  advanced: 'Advanced',
  premium: 'Premium',
};

export function VerificationTierBadge({ level }: { level: VerificationLevel }) {
  if (level === 'unverified') return null;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1 text-sm font-semibold text-gold-text">
      <Star className="size-4 text-gold" fill="currentColor" strokeWidth={0} />
      Verified Supplier — {TIER_LABELS[level]}
    </span>
  );
}
