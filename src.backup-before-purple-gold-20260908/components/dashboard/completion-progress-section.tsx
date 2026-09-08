'use client';

import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Skeleton } from '@/components/ui/skeleton';
import { CompletionProgressWidget } from '@/components/profile/completion-progress-widget';

// Registration Phase 7.1 tasks 3/4 — one call (profile.getCompletionProgress)
// covers the member's own progress plus every business they own, each
// rendered as its own card. Task 4's "subtle badge" ('Profile 60%
// complete — add photo to boost visibility') is a one-line note above
// each full widget, built from that entity's own top recommended action
// rather than a second, separate data source.
export function CompletionProgressSection() {
  const { data, isLoading } = trpc.profile.getCompletionProgress.useQuery();

  if (isLoading) {
    return (
      <div className="mb-6 flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm">
        <Skeleton className="h-4 w-40 rounded" />
        <Skeleton className="h-2.5 rounded-full" />
      </div>
    );
  }

  if (!data?.member && (!data?.businesses || data.businesses.length === 0)) {
    return (
      <div className="mb-6 flex flex-col items-center gap-2 rounded-lg border border-border bg-card p-6 text-center shadow-sm">
        <Sparkles className="size-6 text-gold" strokeWidth={1.5} />
        <p className="text-sm text-text-secondary">
          Complete your profile to unlock a completeness score.{' '}
          <Link href="/complete-profile" className="text-gold underline">
            Get started
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <div className="mb-6 flex flex-col gap-4">
      {data.member && (
        <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
          {data.member.score < 100 && data.member.recommendedNextActions[0] && (
            <p className="mb-2 text-xs text-text-secondary">
              Profile {Math.round((data.member.score / data.member.maxScore) * 100)}% complete —{' '}
              {data.member.recommendedNextActions[0].toLowerCase()} to boost visibility.
            </p>
          )}
          <CompletionProgressWidget
            title="Profile completeness"
            score={data.member.score}
            maxScore={data.member.maxScore}
            breakdown={data.member.breakdown}
            bonusActions={data.member.bonusActions}
          />
        </div>
      )}

      {data.businesses.map((biz) => (
        <div key={biz.businessId} className="rounded-lg border border-border bg-card p-6 shadow-sm">
          {biz.score < 100 && biz.recommendedNextActions[0] && (
            <p className="mb-2 text-xs text-text-secondary">
              {biz.name} {Math.round((biz.score / biz.maxScore) * 100)}% complete — {biz.recommendedNextActions[0].toLowerCase()} to boost
              visibility.
            </p>
          )}
          <CompletionProgressWidget
            title={`${biz.name} completeness`}
            score={biz.score}
            maxScore={biz.maxScore}
            breakdown={biz.breakdown}
            bonusActions={biz.bonusActions}
          />
        </div>
      ))}
    </div>
  );
}
