'use client';

import { showDate } from '@/lib/show-date';
import { trpc } from '@/lib/trpc/client';
import { Skeleton } from '@/components/ui/skeleton';
import { BadgeIcon } from '@/components/profile/badge-icon';

const TIER_LABELS: Record<string, string> = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold', platinum: 'Platinum' };
const TIER_TEXT: Record<string, string> = {
  bronze: 'text-blue-800',
  silver: 'text-slate-600',
  gold: 'text-gold',
  platinum: 'text-violet-600',
};

// Profile Enhancement Phase 2.6 task 5 — "/profile/badges shows all
// available badges with progress toward unearned ones." One combined
// query (`profile.getBadgeProgress`) rather than separately fetching
// the earned list and computing progress client-side, since the award
// engine's own signal computation already has to run server-side
// (client can't be trusted to compute "am I close to earning this").
export function BadgesGrid() {
  const { data, isLoading } = trpc.profile.getBadgeProgress.useQuery();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-28 rounded-lg" />
        ))}
      </div>
    );
  }

  if (!data) return null;

  const earnedCount = data.filter((d) => d.earned).length;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-text-secondary">
        {earnedCount} of {data.length} badges earned.
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {data.map(({ badge, earned, earnedAt, current, target }) => {
          const isRankBased = badge.criteria.type === 'early_adopter';
          const pct = isRankBased ? (earned ? 100 : 0) : target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;

          return (
            <div
              key={badge.id}
              className={`flex flex-col gap-2 rounded-lg border p-4 shadow-sm ${earned ? 'border-gold/50 bg-gold/5' : 'border-border bg-card opacity-90'}`}
            >
              <div className="flex items-center gap-2">
                <span className={`flex size-9 items-center justify-center rounded-full ${earned ? 'bg-gold/15' : 'bg-muted'}`}>
                  <BadgeIcon icon={badge.icon} className={`size-4 ${earned ? 'text-gold' : 'text-text-secondary'}`} />
                </span>
                <div>
                  <p className="font-heading text-sm font-semibold text-foreground">{badge.name}</p>
                  <p className={`text-xs font-medium ${TIER_TEXT[badge.tier] ?? ''}`}>{TIER_LABELS[badge.tier] ?? badge.tier}</p>
                </div>
              </div>
              <p className="text-xs text-text-secondary">{badge.description}</p>

              {earned ? (
                <p className="text-xs font-medium text-success">Earned {earnedAt ? showDate(new Date(earnedAt)) : ''}</p>
              ) : (
                <div className="flex flex-col gap-1">
                  <div role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="h-1.5 w-full overflow-hidden rounded-full bg-border">
                    <div className="h-full rounded-full bg-gold transition-[width] duration-300 ease-out" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="text-xs text-text-secondary">{isRankBased ? `Rank #${current.toLocaleString()} (need top ${target})` : `${current}/${target}`}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
