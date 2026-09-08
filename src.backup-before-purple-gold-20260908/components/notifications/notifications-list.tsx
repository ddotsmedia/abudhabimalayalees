'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Bell, Briefcase, Calendar, Check, MessageCircle, Sparkles, ThumbsUp, Trash2, Trophy, Eye } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

const TABS = [
  { key: 'all' as const, label: 'All' },
  { key: 'endorsement' as const, label: 'Endorsements' },
  { key: 'profile_view' as const, label: 'Views' },
  { key: 'recommendation' as const, label: 'Recommendations' },
  { key: 'message' as const, label: 'Messages' },
  { key: 'job_match' as const, label: 'Jobs' },
  { key: 'event' as const, label: 'Events' },
  { key: 'achievement' as const, label: 'Achievements' },
];

const TYPE_ICON: Record<string, typeof Bell> = {
  endorsement: ThumbsUp,
  profile_view: Eye,
  recommendation: Sparkles,
  message: MessageCircle,
  job_match: Briefcase,
  event: Calendar,
  achievement: Trophy,
};

const ACTION_LABEL: Record<string, string> = {
  endorsement: 'View Profile',
  profile_view: 'View Profile',
  recommendation: 'View',
  message: 'Go to Message',
  job_match: 'Apply Now',
  event: 'View Event',
  achievement: 'View Achievement',
};

function timeAgo(date: string | Date) {
  const diffMs = Date.now() - new Date(date).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function NotificationsList() {
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('all');
  const [page, setPage] = useState(0);
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.notification.getNotifications.useQuery({ limit: 20, offset: page * 20 });
  const markAsRead = trpc.notification.markAsRead.useMutation({ onSuccess: () => utils.notification.getNotifications.invalidate() });
  const deleteNotification = trpc.notification.deleteNotification.useMutation({ onSuccess: () => utils.notification.getNotifications.invalidate() });

  const all = data?.notifications ?? [];
  const filtered = tab === 'all' ? all : all.filter((n) => n.type === tab);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`shrink-0 border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
              tab === key ? 'border-gold text-foreground' : 'border-transparent text-text-secondary hover:text-foreground'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-lg" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-16 text-center">
          <Bell className="size-8 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No notifications yet.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((n) => {
            const Icon = TYPE_ICON[n.type] ?? Bell;
            return (
              <div key={n.id} className={`flex items-start gap-3 rounded-lg border border-border p-4 shadow-sm ${!n.read ? 'bg-gold/5' : 'bg-card'}`}>
                <Icon className="mt-0.5 size-4 shrink-0 text-gold" />
                <div className="min-w-0 flex-1">
                  <p className={`text-sm ${!n.read ? 'font-semibold text-foreground' : 'text-foreground/80'}`}>
                    {n.title}
                    {n.actorName && <span className="font-normal text-text-secondary"> · {n.actorName}</span>}
                  </p>
                  <p className="text-xs text-text-secondary">{timeAgo(n.createdAt)}</p>
                  {n.link && (
                    <Link href={n.link} className="mt-1 inline-block text-xs font-medium text-gold hover:underline">
                      {ACTION_LABEL[n.type] ?? 'View'}
                    </Link>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {!n.read && (
                    <button type="button" aria-label="Mark as read" onClick={() => markAsRead.mutate({ id: n.id })} className="flex size-7 items-center justify-center rounded-lg text-text-secondary hover:bg-background hover:text-success">
                      <Check className="size-4" />
                    </button>
                  )}
                  <button type="button" aria-label="Delete" onClick={() => deleteNotification.mutate({ id: n.id })} className="flex size-7 items-center justify-center rounded-lg text-text-secondary hover:bg-background hover:text-error">
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            );
          })}
          {all.length >= 20 && (
            <Button variant="outline" onClick={() => setPage((p) => p + 1)}>
              Load More
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
