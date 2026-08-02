'use client';

import Link from 'next/link';
import { Bell, Briefcase, Calendar, CheckCheck, Eye, MessageCircle, Sparkles, Star, ThumbsUp, Trophy } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent } from '@/components/ui/dropdown-menu';

const TYPE_ICON: Record<string, typeof Bell> = {
  endorsement: ThumbsUp,
  profile_view: Eye,
  recommendation: Sparkles,
  message: MessageCircle,
  job_match: Briefcase,
  event: Calendar,
  achievement: Trophy,
  review: Star,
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

// Engagement Phase 5, re-prompted — Feature 4's navbar bell. Self-
// contained auth check (renders nothing signed-out) so SiteHeader
// doesn't need to thread session state through — same "small client
// island checks its own session" posture as UserMenu right next to it.
export function NotificationBell() {
  const { data: session } = authClient.useSession();
  const utils = trpc.useUtils();
  const { data } = trpc.notification.getNotifications.useQuery({ limit: 10, offset: 0 }, { enabled: !!session, refetchInterval: 60_000 });
  const markAllAsRead = trpc.notification.markAllAsRead.useMutation({ onSuccess: () => utils.notification.getNotifications.invalidate() });
  const markAsRead = trpc.notification.markAsRead.useMutation({ onSuccess: () => utils.notification.getNotifications.invalidate() });

  if (!session) return null;

  const unreadCount = data?.unreadCount ?? 0;
  const notifications = data?.notifications ?? [];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="relative flex size-8 items-center justify-center rounded-lg text-foreground/70 outline-none transition-colors hover:bg-muted hover:text-foreground">
        <Bell className="size-4.5" />
        {unreadCount > 0 && <span className="absolute top-1 right-1 size-2 rounded-full bg-error" />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <span className="text-sm font-medium text-foreground">Notifications</span>
          {unreadCount > 0 && (
            <button type="button" onClick={() => markAllAsRead.mutate()} className="flex items-center gap-1 text-xs text-gold hover:underline">
              <CheckCheck className="size-3.5" /> Mark all as read
            </button>
          )}
        </div>
        <div className="max-h-80 overflow-y-auto">
          {notifications.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-text-secondary">No notifications yet.</p>
          ) : (
            notifications.map((n) => {
              const Icon = TYPE_ICON[n.type] ?? Bell;
              const content = (
                <div className={`flex items-start gap-2.5 px-3 py-2.5 ${!n.read ? 'bg-gold/5' : ''}`} onClick={() => !n.read && markAsRead.mutate({ id: n.id })}>
                  <Icon className="mt-0.5 size-4 shrink-0 text-gold" />
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm ${!n.read ? 'font-semibold text-foreground' : 'text-foreground/80'}`}>{n.title}</p>
                    <p className="text-xs text-text-secondary">{timeAgo(n.createdAt)}</p>
                  </div>
                </div>
              );
              return n.link ? (
                <Link key={n.id} href={n.link} className="block hover:bg-background">
                  {content}
                </Link>
              ) : (
                <div key={n.id} className="hover:bg-background">
                  {content}
                </div>
              );
            })
          )}
        </div>
        <div className="border-t border-border p-2">
          <Button variant="ghost" size="sm" className="w-full" render={<Link href="/notifications" />}>
            View all notifications
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
