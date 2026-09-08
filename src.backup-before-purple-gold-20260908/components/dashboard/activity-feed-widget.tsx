'use client';

import Link from 'next/link';
import { Briefcase, Building2, Star, Trophy } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const REFRESH_MS = 60_000;

function timeAgo(date: string | Date) {
  const diffMs = Date.now() - new Date(date).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

// Animations & Real-time Phase 1 — "activity feed," scoped to what's
// real. This app has no generic "post"/like/comment concept anywhere
// (checked before building this — `posts` is admin-authored news, not
// member posts), so this is NOT a live comment/like stream. It merges 4
// genuinely-timestamped public events (feed.getRecentActivity): new
// published businesses, new published jobs, new approved reviews, and
// featured achievements — the last one already had a real precedent
// right next to this widget (FeaturedAchievementsWidget, Engagement
// Phase 5's own "community feed"), extended rather than duplicated.
// Poll-refreshed every 60s, not a fabricated push.
export function ActivityFeedWidget() {
  const { data, isLoading } = trpc.feed.getRecentActivity.useQuery(undefined, { refetchInterval: REFRESH_MS });

  if (isLoading) return <Skeleton className="h-32 rounded-lg" />;
  if (!data || data.items.length === 0) return null;

  return (
    <Card className="rounded-lg shadow-sm ring-border">
      <CardContent className="flex flex-col gap-3 py-5">
        <h3 className="font-heading text-base font-medium text-foreground">Recent Activity</h3>
        <div className="flex flex-col gap-2">
          {data.items.slice(0, 5).map((item) => (
            <ActivityRow key={`${item.type}-${item.id}`} item={item} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

type ActivityItem = {
  type: 'business' | 'job' | 'review' | 'achievement';
  id: string;
  createdAt: Date | string;
  name?: string;
  category?: string;
  title?: string;
  company?: string;
  businessId?: string;
  businessName?: string;
  rating?: number;
  memberName?: string;
  achievement?: string;
  icon?: string | null;
};

function ActivityRow({ item }: { item: ActivityItem }) {
  let icon = <Building2 className="size-4 text-gold" />;
  let text: React.ReactNode = null;
  let href = '#';

  if (item.type === 'business') {
    icon = <Building2 className="size-4 text-gold" />;
    text = (
      <>
        New business listed: <span className="font-medium">{item.name}</span>
      </>
    );
    href = `/business-directory/${item.id}`;
  } else if (item.type === 'job') {
    icon = <Briefcase className="size-4 text-gold" />;
    text = (
      <>
        New job posted: <span className="font-medium">{item.title}</span> at {item.company}
      </>
    );
    href = `/jobs/${item.id}`;
  } else if (item.type === 'review') {
    icon = <Star className="size-4 text-gold" />;
    text = (
      <>
        {item.rating}-star review on <span className="font-medium">{item.businessName}</span>
      </>
    );
    href = `/business-directory/${item.businessId}`;
  } else {
    icon = <Trophy className="size-4 text-gold" />;
    text = (
      <>
        <span className="mr-1">{item.icon}</span>
        <span className="font-medium">{item.memberName}</span> achieved {item.achievement}
      </>
    );
    href = `/directory`;
  }

  return (
    <Link href={href} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background p-3 hover:bg-muted/50">
      <p className="flex min-w-0 items-center gap-2 text-sm text-foreground">
        {icon}
        <span className="min-w-0 truncate">{text}</span>
      </p>
      <span className="shrink-0 text-xs text-text-secondary">{timeAgo(item.createdAt)}</span>
    </Link>
  );
}
