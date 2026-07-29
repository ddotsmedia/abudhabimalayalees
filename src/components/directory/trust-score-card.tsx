'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, Trophy } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { cn } from '@/lib/utils';

const TIER_STYLE: Record<string, string> = {
  Newcomer: 'bg-text-secondary/10 text-text-secondary',
  Active: 'bg-blue-500/10 text-blue-600',
  Trusted: 'bg-success/10 text-success',
  Established: 'bg-gold/10 text-gold-text',
  Ambassador: 'bg-purple-500/10 text-purple-600',
};

const RADIUS = 36;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function CircularScore({ score }: { score: number }) {
  const offset = CIRCUMFERENCE - (score / 100) * CIRCUMFERENCE;
  return (
    <div className="relative flex size-24 shrink-0 items-center justify-center">
      <svg viewBox="0 0 80 80" className="size-24 -rotate-90">
        <circle cx="40" cy="40" r={RADIUS} fill="none" stroke="var(--border)" strokeWidth="6" />
        <circle
          cx="40"
          cy="40"
          r={RADIUS}
          fill="none"
          stroke="var(--gold)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute font-heading text-xl font-semibold text-foreground">{score}</span>
    </div>
  );
}

// Advanced Security Phase 4, re-prompted — Feature 4. Client component
// (needs its own tRPC query) dropped into the otherwise-server-rendered
// /directory/[id] page, same "small client island inside a server page"
// pattern as ShareProfileButton/ProfileQrButton on that same page.
export function TrustScoreCard({ memberId }: { memberId: string }) {
  const { data } = trpc.members.getTrustScore.useQuery({ memberId });
  const [showBreakdown, setShowBreakdown] = useState(false);

  if (!data || !data.breakdown) return null;

  return (
    <div className="mt-3 flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-4 shadow-sm">
      <div className="flex items-center gap-4">
        <CircularScore score={data.score} />
        <div className="flex flex-col items-start gap-1.5">
          <span className={cn('rounded-full px-2.5 py-1 text-sm font-medium', TIER_STYLE[data.tier] ?? TIER_STYLE.Newcomer)}>{data.tier}</span>
          <button type="button" onClick={() => setShowBreakdown((v) => !v)} className="flex items-center gap-1 text-xs text-text-secondary hover:text-foreground">
            Breakdown
            <ChevronDown className={cn('size-3.5 transition-transform', showBreakdown && 'rotate-180')} />
          </button>
        </div>
      </div>

      {showBreakdown && (
        <dl className="grid w-full grid-cols-2 gap-x-4 gap-y-1 text-sm">
          <dt className="text-text-secondary">Verification</dt>
          <dd className="text-right text-foreground">+{data.breakdown.verification}</dd>
          <dt className="text-text-secondary">Endorsements</dt>
          <dd className="text-right text-foreground">+{data.breakdown.endorsements}</dd>
          <dt className="text-text-secondary">References</dt>
          <dd className="text-right text-foreground">+{data.breakdown.references}</dd>
          <dt className="text-text-secondary">Activity</dt>
          <dd className="text-right text-foreground">+{data.breakdown.activity}</dd>
          <dt className="text-text-secondary">Engagement</dt>
          <dd className="text-right text-foreground">+{data.breakdown.engagement}</dd>
          <dt className="font-medium text-foreground">Total</dt>
          <dd className="text-right font-medium text-foreground">{data.breakdown.total}</dd>
        </dl>
      )}

      <Link href="/leaderboard/trust" className="flex items-center gap-1 text-xs font-medium text-gold hover:underline">
        <Trophy className="size-3.5" /> View leaderboard
      </Link>
    </div>
  );
}
