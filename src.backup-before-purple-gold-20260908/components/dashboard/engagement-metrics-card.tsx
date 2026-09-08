'use client';

import { Activity } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Skeleton } from '@/components/ui/skeleton';

const RISK_STYLES: Record<'low' | 'medium' | 'high', string> = {
  low: 'bg-success/10 text-success',
  medium: 'bg-amber-500/10 text-amber-600',
  high: 'bg-error/10 text-error',
};

function relativeDays(date: Date | string | null | undefined): string {
  if (!date) return 'Never';
  const days = Math.floor((Date.now() - new Date(date).getTime()) / (1000 * 60 * 60 * 24));
  if (days <= 0) return 'Today';
  return `${days}d ago`;
}

// Profile Enhancement Phase 1.5 task 4 — "view engagement metrics on
// dashboard" (the verify step's own literal wording), placed on
// dashboard-view.tsx's 'profile' tab alongside Phase 1.4's
// NextStepsNudge, the same real self-insight cluster that tab has been
// building up rather than staying a dead link-out card.
export function EngagementMetricsCard() {
  const { data, isLoading } = trpc.members.getEngagementMetrics.useQuery();

  if (isLoading) return <Skeleton className="h-32 rounded-lg" />;
  if (!data?.hasProfile) return null;

  const { engagementScore, churnRisk, inputs } = data;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
          <Activity className="size-4 text-gold" />
          Engagement
        </p>
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${RISK_STYLES[churnRisk]}`}>{churnRisk} risk</span>
      </div>

      <div className="flex items-baseline gap-1.5">
        <span className="font-heading text-2xl font-semibold text-foreground">{engagementScore}</span>
        <span className="text-sm text-text-secondary">/ 100</span>
      </div>

      <dl className="grid grid-cols-2 gap-2 text-xs text-text-secondary sm:grid-cols-4">
        <div>
          <dt>Profile views (30d)</dt>
          <dd className="font-medium text-foreground">{inputs.profileViews30d}</dd>
        </div>
        <div>
          <dt>Conversations (30d)</dt>
          <dd className="font-medium text-foreground">{inputs.conversationsStarted}</dd>
        </div>
        <div>
          <dt>Jobs applied (30d)</dt>
          <dd className="font-medium text-foreground">{inputs.jobsApplied}</dd>
        </div>
        <div>
          <dt>Classifieds views</dt>
          <dd className="font-medium text-foreground">{inputs.classifiedsViews}</dd>
        </div>
      </dl>

      <p className="text-xs text-text-secondary">Last login: {relativeDays(inputs.lastLogin)}</p>
    </div>
  );
}
