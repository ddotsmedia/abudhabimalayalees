import { BadgeCheck } from 'lucide-react';

// Registration Phase 4.1 task 3 — shared between /directory/[id]
// (email/phone/linkedin) and /business-directory/[id] (license/
// business), so the two directories can never drift into showing badges
// differently. One consistent pill style (gold, checkmark, label) rather
// than a different icon per badge type — this app's existing badges
// (career level, isFeatured star, skill proficiency) are all similarly
// minimal, and the brand-accurate LinkedIn mark is a login-button detail
// (social-auth-buttons.tsx), not something a verification pill needs.
const BADGE_LABELS: Record<string, string> = {
  email: 'Email',
  phone: 'Phone',
  linkedin: 'LinkedIn',
  license: 'License',
  business: 'Verified Business',
};

export type BadgeRow = { badgeType: string };

export function VerificationBadges({ badges }: { badges: BadgeRow[] }) {
  if (badges.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5">
      {badges.map((badge) => (
        <span
          key={badge.badgeType}
          className="flex items-center gap-1 rounded-full bg-gold/10 px-2 py-0.5 text-xs font-medium text-foreground/90"
        >
          <BadgeCheck className="size-3.5 text-gold" />
          {BADGE_LABELS[badge.badgeType] ?? badge.badgeType}
        </span>
      ))}
    </div>
  );
}
