'use client';

import { trpc } from '@/lib/trpc/client';
import { Skeleton } from '@/components/ui/skeleton';
import { SocialLinksSection } from '@/components/profile/social-links-section';

// Registration Phase 6.4 — thin wrapper so /profile/page.tsx (a Server
// Component) doesn't need to fetch member data itself; same split as
// MemberCoverSection (Phase 6.2). SocialLinksSection needs a concrete
// `memberId` for its own `getSocialLinks` query, unlike CoverImageSection
// which only ever needed the member-shorthand target — so a brand-new
// member with no row yet (no `profile.id`) sees a "save first" message
// instead, same gating as complete-profile-form.tsx's own cover section.
export function MemberSocialLinksSection() {
  const { data: profile, isLoading } = trpc.members.getOwnProfile.useQuery();

  if (isLoading) {
    return (
      <div className="rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <Skeleton className="h-10 rounded-lg" />
      </div>
    );
  }

  return (
    <div id="social-links" className="rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      {profile?.id ? (
        <SocialLinksSection target={{ type: 'member', memberId: profile.id }} />
      ) : (
        <p className="text-sm text-text-secondary">Save your profile once below, then come back to add social links.</p>
      )}
    </div>
  );
}
