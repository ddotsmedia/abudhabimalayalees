'use client';

import { TrendingDown } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Skeleton } from '@/components/ui/skeleton';

const RISK_BADGE: Record<'medium' | 'high', string> = {
  high: 'bg-error/10 text-error',
  medium: 'bg-amber-500/10 text-amber-600',
};

function relativeDays(date: Date | string | null): string {
  if (!date) return 'Never';
  const days = Math.floor((Date.now() - new Date(date).getTime()) / (1000 * 60 * 60 * 24));
  if (days <= 0) return 'Today';
  return `${days}d ago`;
}

// Profile Enhancement Phase 1.5 task 4 — admin-only, read-only view of
// every member currently flagged medium/high churn risk. Reads the
// persisted profile_engagement_metrics snapshot (see admin.ts's
// getChurnRiskMembers), kept fresh by the weekly re-engagement sweep
// and by individual members' own self-service `/dashboard` views.
export function AdminChurnRisk() {
  const { data, isLoading } = trpc.admin.getChurnRiskMembers.useQuery();

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Churn Risk</h1>
      <p className="mt-1 text-sm text-text-secondary">{data ? `${data.length} member(s) at medium or high churn risk` : 'Loading...'}</p>

      {isLoading ? (
        <div className="mt-6 flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : !data || data.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-3 text-center">
          <TrendingDown className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No members currently at churn risk.</p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-muted/50 text-xs text-text-secondary">
              <tr>
                <th className="px-4 py-2 font-medium">Member</th>
                <th className="px-4 py-2 font-medium">Risk</th>
                <th className="px-4 py-2 font-medium">Score</th>
                <th className="px-4 py-2 font-medium">Last login</th>
                <th className="px-4 py-2 font-medium">Views (30d)</th>
                <th className="px-4 py-2 font-medium">Conversations</th>
                <th className="px-4 py-2 font-medium">Jobs applied</th>
                <th className="px-4 py-2 font-medium">Classifieds views</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={row.memberId} className="border-t border-border">
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-foreground">{row.name}</p>
                    <p className="text-xs text-text-secondary">{row.email}</p>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${RISK_BADGE[row.churnRisk as 'medium' | 'high']}`}>{row.churnRisk}</span>
                  </td>
                  <td className="px-4 py-2.5 text-foreground">{row.engagementScore}/100</td>
                  <td className="px-4 py-2.5 text-text-secondary">{relativeDays(row.lastLogin)}</td>
                  <td className="px-4 py-2.5 text-text-secondary">{row.profileViews30d}</td>
                  <td className="px-4 py-2.5 text-text-secondary">{row.conversationsStarted}</td>
                  <td className="px-4 py-2.5 text-text-secondary">{row.jobsApplied}</td>
                  <td className="px-4 py-2.5 text-text-secondary">{row.classifiedsViews}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
