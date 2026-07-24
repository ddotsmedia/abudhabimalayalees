'use client';

import { useId } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Gauge, ArrowRight, Sparkles } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Skeleton } from '@/components/ui/skeleton';
import { MAX_PROFILE_STRENGTH } from '@/lib/profile-strength';

// Optimization Phase 5's own dynamic-import-for-recharts precedent —
// the pie chart's recharts bundle shouldn't ship on every /profile load
// for every viewer, only when this section actually mounts.
const ProfileStrengthPieChart = dynamic(
  () => import('@/components/profile/profile-strength-pie-chart').then((m) => m.ProfileStrengthPieChart),
  { ssr: false, loading: () => <Skeleton className="h-56 rounded-lg" /> }
);

// Profile Enhancement Phase 1.4 task 4 — a deliberately separate widget
// from CompletionProgressWidget/CompletionProgressSection (Registration
// Phase 7.1, already on /dashboard and /complete-profile): different
// score, different weights, a pie-chart breakdown, and its own
// motivational copy. Placed on /profile (not "/dashboard/profile" —
// that's just a placeholder card linking out to /profile, confirmed by
// reading dashboard-view.tsx's own 'profile' tab, same non-route gap
// Phase 7.1/1.3 already reconciled) alongside this app's other
// profile-insight widgets (ProfileOptimizationSection, MemberSummarySection).
export function ProfileStrengthSection() {
  const labelId = useId();
  const { data, isLoading } = trpc.profile.calculateStrength.useQuery();

  if (isLoading) {
    return <Skeleton className="h-64 rounded-lg" />;
  }
  if (!data?.hasProfile) return null;

  const { score, breakdown, nextSteps, message } = data;
  const barColor = score >= 75 ? 'bg-success' : score >= 50 ? 'bg-amber-500' : 'bg-error';
  const textColor = score >= 75 ? 'text-success' : score >= 50 ? 'text-amber-600' : 'text-error';

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex items-center gap-2">
        <Gauge className="size-5 text-gold" />
        <h2 className="font-heading text-lg font-semibold text-foreground">Profile Strength</h2>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-sm">
          <span id={labelId} className="font-medium text-foreground">
            Overall strength
          </span>
          <span aria-live="polite" className={`font-medium ${textColor}`}>
            {score}/{MAX_PROFILE_STRENGTH}
          </span>
        </div>
        <div role="progressbar" aria-labelledby={labelId} aria-valuenow={score} aria-valuemin={0} aria-valuemax={MAX_PROFILE_STRENGTH} className="h-2.5 w-full overflow-hidden rounded-full bg-border">
          <div className={`h-full rounded-full transition-[width] duration-500 ease-out ${barColor}`} style={{ width: `${score}%` }} />
        </div>
        <p className="flex items-center gap-1.5 text-sm text-text-secondary">
          <Sparkles className="size-4 shrink-0 text-gold" />
          {message}
        </p>
      </div>

      <ProfileStrengthPieChart breakdown={breakdown} />

      {nextSteps.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium text-text-secondary">Next steps</p>
          <ul className="flex flex-col gap-1.5">
            {nextSteps.map((step) => (
              <li key={step.key}>
                <Link
                  href={step.jumpTo}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground transition-colors hover:border-gold/60"
                >
                  <span>{step.label}</span>
                  <span className="flex shrink-0 items-center gap-1 text-xs text-gold-text">
                    +{step.points} pts <ArrowRight className="size-3.5" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
