'use client';

import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Skeleton } from '@/components/ui/skeleton';

// Profile Enhancement Phase 1.2 task 4 — "/profile shows summary
// prominently." professionalSummary is only ever edited on
// /complete-profile (Registration Phase 2.1); this is a read-only
// display, placed above ProfileForm on this page so it's the first
// content a member sees, not a second edit surface for the same field.
// Re-uses members.getOwnProfile — same query key ProfileForm already
// fetches, so React Query dedupes it into one request rather than two.
export function MemberSummarySection() {
  const { data: profile, isLoading } = trpc.members.getOwnProfile.useQuery();

  if (isLoading) {
    return <Skeleton className="h-24 rounded-lg" />;
  }

  if (!profile) return null;

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex items-center gap-2">
        <Sparkles className="size-5 text-gold" />
        <h2 className="font-heading text-lg font-semibold text-foreground">Professional Summary</h2>
      </div>
      {profile.professionalSummary ? (
        <p className="text-text-secondary">{profile.professionalSummary}</p>
      ) : (
        <p className="text-sm text-text-secondary">
          You haven&apos;t added a professional summary yet.{' '}
          <Link href="/complete-profile" className="text-gold-text underline">
            Generate one with AI
          </Link>{' '}
          or write your own.
        </p>
      )}
    </div>
  );
}
