'use client';

import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';

function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Engagement Phase 5, re-prompted — Feature 3's truncated-to-5 summary,
// used on both /directory/[id] and (untruncated) the full timeline page.
export function AchievementsSection({ memberId, limit, showViewAll }: { memberId: string; limit?: number; showViewAll?: boolean }) {
  const { data } = trpc.members.getAchievements.useQuery({ memberId });
  const achievements = data?.achievements ?? [];
  if (achievements.length === 0) return null;

  const shown = limit ? achievements.slice(0, limit) : achievements;

  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <h2 className="flex items-center gap-1.5 text-sm font-medium text-foreground">🏆 {achievements.length} Achievements</h2>
      <ol className="flex flex-col gap-2">
        {shown.map((a, i) => (
          <li key={i} className="flex items-start gap-2 rounded-lg border border-border bg-card px-3 py-2 text-left">
            <span className="text-lg leading-none">{a.icon}</span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">{a.title}</p>
              {a.description && <p className="text-xs text-text-secondary">{a.description}</p>}
              <p className="text-xs text-text-secondary">Achieved {formatDate(a.date)}</p>
            </div>
          </li>
        ))}
      </ol>
      {showViewAll && achievements.length > (limit ?? 0) && (
        <Link href={`/directory/${memberId}/achievements`} className="inline-flex min-h-11 items-center text-xs font-medium text-gold hover:underline">
          View all achievements
        </Link>
      )}
    </div>
  );
}
