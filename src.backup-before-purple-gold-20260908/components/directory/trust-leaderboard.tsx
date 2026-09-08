'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Minus, TrendingUp, TrendingDown } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { authClient } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 20;
const RANK_MEDALS: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' };

function GrowthIcon({ growth }: { growth: 'up' | 'down' | 'steady' }) {
  if (growth === 'up') return <TrendingUp className="size-4 text-success" />;
  if (growth === 'down') return <TrendingDown className="size-4 text-error" />;
  return <Minus className="size-4 text-text-secondary" />;
}

// Advanced Security Phase 4, re-prompted — Feature 4. `timeframe` is
// accepted (task's own literal input) but doesn't change the sort — see
// members.ts's getTrustLeaderboard's own comment on why a real week/
// month/year-old score snapshot doesn't exist in this schema; `growth`
// is disclosed as always 'steady' for the same reason, not fabricated.
export function TrustLeaderboard() {
  const [timeframe, setTimeframe] = useState<'week' | 'month' | 'year'>('month');
  const [page, setPage] = useState(1);
  const { data: session } = authClient.useSession();
  const { data: ownProfile } = trpc.members.getOwnProfile.useQuery(undefined, { enabled: !!session });
  const { data, isLoading } = trpc.members.getTrustLeaderboard.useQuery({ timeframe, limit: 100 });

  const rows = data?.leaderboard ?? [];
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <Select
        value={timeframe}
        onValueChange={(v) => {
          setTimeframe(v as 'week' | 'month' | 'year');
          setPage(1);
        }}
      >
        <SelectTrigger className="w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="week">This Week</SelectItem>
          <SelectItem value="month">This Month</SelectItem>
          <SelectItem value="year">This Year</SelectItem>
        </SelectContent>
      </Select>

      {isLoading ? (
        <div className="mt-6 flex flex-col gap-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-14 rounded-lg" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <p className="mt-8 text-center text-text-secondary">No ranked members yet.</p>
      ) : (
        <>
          {/* Desktop table */}
          <div className="mt-6 hidden overflow-x-auto rounded-lg border border-border sm:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-background text-xs text-text-secondary">
                <tr>
                  <th className="px-4 py-2">Rank</th>
                  <th className="px-4 py-2">Member</th>
                  <th className="px-4 py-2">Score</th>
                  <th className="px-4 py-2">Tier</th>
                  <th className="px-4 py-2">Growth</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((row) => {
                  const isYou = ownProfile && row.memberId === ownProfile.id;
                  return (
                    <tr key={row.memberId} className={cn('border-t border-border', isYou && 'bg-gold/10')}>
                      <td className="px-4 py-3 font-medium text-foreground">{RANK_MEDALS[row.rank] ?? row.rank}</td>
                      <td className="px-4 py-3 text-foreground">
                        <Link href={`/directory/${row.memberId}`} className="hover:underline">
                          {row.memberName}
                        </Link>
                        {isYou && <span className="ml-2 text-xs text-gold">You are here</span>}
                      </td>
                      <td className="px-4 py-3 text-foreground">{row.score}</td>
                      <td className="px-4 py-3 text-text-secondary">{row.tier}</td>
                      <td className="px-4 py-3">
                        <GrowthIcon growth={row.growth} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="mt-6 flex flex-col gap-2 sm:hidden">
            {pageRows.map((row) => {
              const isYou = ownProfile && row.memberId === ownProfile.id;
              return (
                <div key={row.memberId} className={cn('flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3', isYou && 'bg-gold/10')}>
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-center font-medium text-foreground">{RANK_MEDALS[row.rank] ?? row.rank}</span>
                    <div>
                      <p className="font-medium text-foreground">
                        {row.memberName}
                        {isYou && <span className="ml-1 text-xs text-gold">(You)</span>}
                      </p>
                      <p className="text-xs text-text-secondary">{row.tier}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium text-foreground">{row.score}</span>
                    <GrowthIcon growth={row.growth} />
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-3">
              <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                Previous
              </Button>
              <span className="text-sm text-text-secondary">
                Page {page} of {totalPages}
              </span>
              <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
