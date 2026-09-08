'use client';

import { useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

const FILTERS = [
  { key: 'all' as const, label: 'All' },
  { key: 'profile' as const, label: 'Profile' },
  { key: 'connections' as const, label: 'Connections' },
  { key: 'verification' as const, label: 'Verification' },
  { key: 'milestones' as const, label: 'Milestones' },
];

// Task's own filter-tab groupings — a plain categorization of the 12
// achievement types, not a separate DB column.
const TYPE_CATEGORY: Record<string, (typeof FILTERS)[number]['key']> = {
  profile_complete: 'profile',
  first_connection: 'connections',
  connections_100: 'connections',
  verification_level_2: 'verification',
  verification_level_3: 'verification',
  first_job_application: 'milestones',
  first_endorsement: 'milestones',
  trust_score_50: 'milestones',
  trust_score_75: 'milestones',
  trust_score_100: 'milestones',
  event_attended: 'milestones',
  business_listed: 'milestones',
};

function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function AchievementsTimeline({ memberId, memberName }: { memberId: string; memberName: string }) {
  const { data, isLoading } = trpc.members.getAchievements.useQuery({ memberId });
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['key']>('all');
  const [expanded, setExpanded] = useState<number | null>(null);
  const [sharedIndex, setSharedIndex] = useState<number | null>(null);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-lg" />
        ))}
      </div>
    );
  }

  const achievements = data?.achievements ?? [];
  const filtered = filter === 'all' ? achievements : achievements.filter((a) => TYPE_CATEGORY[a.type] === filter);

  const handleShare = async (index: number, title: string) => {
    const text = `${memberName} unlocked "${title}" on Abu Dhabi Malayalees!`;
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch {
        // User cancelled the native share sheet — fall through to clipboard.
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setSharedIndex(index);
      setTimeout(() => setSharedIndex(null), 2000);
    } catch {
      // Clipboard unavailable — nothing further to fall back to here.
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-1 overflow-x-auto border-b border-border">
        {FILTERS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`shrink-0 border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
              filter === key ? 'border-gold text-foreground' : 'border-transparent text-text-secondary hover:text-foreground'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="py-10 text-center text-text-secondary">No achievements in this category yet.</p>
      ) : (
        <ol className="relative flex flex-col gap-4 border-l border-border pl-6">
          {filtered.map((a, i) => {
            const isExpanded = expanded === i;
            return (
              <li key={i} className="relative">
                <span className="absolute top-1.5 -left-[calc(1.5rem+4.5px)] flex size-3 items-center justify-center rounded-full bg-gold" />
                <button type="button" onClick={() => setExpanded(isExpanded ? null : i)} className="flex w-full flex-col gap-1 rounded-lg border border-border bg-card p-4 text-left shadow-sm">
                  <div className="flex items-start gap-3">
                    <span className="text-2xl leading-none">{a.icon}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-heading font-semibold text-foreground">{a.title}</p>
                      <p className="text-xs text-text-secondary">Achieved {formatDate(a.date)}</p>
                    </div>
                  </div>
                  {isExpanded && a.description && <p className="mt-1 text-sm text-text-secondary">{a.description}</p>}
                </button>
                {isExpanded && (
                  <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => handleShare(i, a.title)}>
                    {sharedIndex === i ? <Check className="size-3.5" /> : <Share2 className="size-3.5" />}
                    {sharedIndex === i ? 'Copied' : 'Share achievement'}
                  </Button>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
