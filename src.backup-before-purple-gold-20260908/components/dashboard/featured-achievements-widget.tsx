'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const REACTIONS = ['🎉', '💪', '🌟'] as const;

function timeAgo(date: string | Date) {
  const diffMs = Date.now() - new Date(date).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

// Engagement Phase 5, re-prompted — Feature 3's community-feed widget.
// Reactions are local-only UI state (task's own "Like button/celebration
// reactions" has no backing table anywhere in this brief — no likes/
// reactions schema exists for achievements, same "presentational only"
// scope as career-path-section.tsx's own action-plan checklist). A real
// persisted reaction system would be a genuinely new feature beyond
// this task's own literal ask. See BLOCKERS.md.
export function FeaturedAchievementsWidget() {
  const { data, isLoading } = trpc.feed.getFeaturedAchievements.useQuery();
  const [reacted, setReacted] = useState<Record<number, string | null>>({});

  if (isLoading) return <Skeleton className="h-32 rounded-lg" />;
  if (!data || data.achievements.length === 0) return null;

  return (
    <Card className="rounded-lg shadow-sm ring-border">
      <CardContent className="flex flex-col gap-3 py-5">
        <h3 className="font-heading text-base font-medium text-foreground">Community Achievements</h3>
        <div className="flex flex-col gap-2">
          {data.achievements.slice(0, 5).map((a, i) => (
            <div key={i} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background p-3">
              <p className="text-sm text-foreground">
                <span className="mr-1.5">{a.icon}</span>
                <span className="font-medium">{a.memberName}</span> achieved <span className="font-medium">{a.achievement}</span>
              </p>
              <div className="flex shrink-0 items-center gap-2">
                <span className="text-xs text-text-secondary">{timeAgo(a.timestamp)}</span>
                <div className="flex gap-0.5">
                  {REACTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => setReacted((prev) => ({ ...prev, [i]: prev[i] === emoji ? null : emoji }))}
                      className={`rounded-full px-1 text-sm ${reacted[i] === emoji ? 'bg-gold/20' : 'hover:bg-background'}`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
