'use client';

import Link from 'next/link';
import { ArrowRight, ListChecks } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Skeleton } from '@/components/ui/skeleton';

// Profile Enhancement Phase 1.4 task 3 — gives `profile.getNextSteps` a
// real, distinct call site instead of being a second procedure the UI
// never actually calls: this app's own dashboard 'profile' tab
// (`dashboard-view.tsx`) was, before this phase, just a static
// "Manage your member profile details" placeholder linking out to
// /profile — the exact gap this project has flagged repeatedly
// (Registration Phase 7.1, Profile Enhancement Phase 1.3) as
// "/dashboard/profile isn't a real route, just a link-out card." Rather
// than leave it a dead end, it now shows the same lightweight top-3
// next-steps list `profile.calculateStrength`'s own nextSteps field
// would carry, without the heavier full breakdown/pie-chart payload
// that stays exclusively on the real /profile page's own
// ProfileStrengthSection.
export function NextStepsNudge() {
  const { data, isLoading } = trpc.profile.getNextSteps.useQuery();

  if (isLoading) return <Skeleton className="h-24 rounded-lg" />;
  if (!data?.hasProfile || data.nextSteps.length === 0) return null;

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4">
      <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
        <ListChecks className="size-4 text-gold" />
        Boost your profile
      </p>
      <ul className="flex flex-col gap-1.5">
        {data.nextSteps.map((step) => (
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
  );
}
