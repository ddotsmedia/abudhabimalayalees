'use client';

import { trpc } from '@/lib/trpc/client';
import { Skeleton } from '@/components/ui/skeleton';
import { CoverImageSection } from '@/components/profile/cover-image-section';

// Registration Phase 6.2 — thin wrapper so /profile/page.tsx (a Server
// Component) doesn't need to fetch member data itself just to hand
// CoverImageSection its two props; same "outer component only handles
// fetching" shape as ProfileForm's own split (see BLOCKERS.md there).
export function MemberCoverSection() {
  const utils = trpc.useUtils();
  const { data: profile, isLoading } = trpc.members.getOwnProfile.useQuery();

  if (isLoading) {
    return (
      <div className="rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <Skeleton className="h-28 rounded-lg sm:h-36" />
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <CoverImageSection
        target={{ type: 'member' }}
        coverImageUrl={profile?.coverImageUrl ?? null}
        coverImageAttribution={profile?.coverImageAttribution ?? null}
        subjectName={profile?.name ?? 'Member'}
        onSaved={() => utils.members.getOwnProfile.invalidate()}
      />
    </div>
  );
}
