import { Shield, ShieldCheck, ShieldPlus, ShieldUser } from 'lucide-react';

// Advanced Security Phase 4.1 task 6 — a single shield icon distinct from
// VerificationBadges' pill row (Registration Phase 4.1), which shows the
// email/phone/linkedin/license/business badges by *type*; this one shows
// the member's overall 0-4 identity-verification *depth* (see
// src/lib/member-verification-level.ts) as one glanceable icon, same
// "one badge = one number" shape as businesses' verification-tier-badge.tsx.
// Level 0 renders nothing — an unverified member gets no shield at all,
// not a greyed-out placeholder one.
const LEVEL_CONFIG = {
  1: { Icon: Shield, label: 'Email Verified', className: 'bg-muted text-text-secondary' },
  2: { Icon: ShieldCheck, label: 'Phone Verified', className: 'bg-gold/10 text-gold' },
  3: { Icon: ShieldPlus, label: 'Document Verified', className: 'bg-gold/15 text-gold' },
  4: { Icon: ShieldUser, label: 'Professional Verified', className: 'bg-gold text-foreground' },
} as const;

export function VerificationLevelBadge({ level }: { level: number }) {
  const config = LEVEL_CONFIG[level as 1 | 2 | 3 | 4];
  if (!config) return null;
  const { Icon, label, className } = config;

  return (
    <span
      title={label}
      className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${className}`}
    >
      <Icon className="size-3.5" />
      {label}
    </span>
  );
}
