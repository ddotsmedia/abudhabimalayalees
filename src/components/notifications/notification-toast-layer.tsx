'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, Briefcase, Calendar, Eye, MessageCircle, Sparkles, Star, ThumbsUp, Trophy, X } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { trpc } from '@/lib/trpc/client';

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

const STORAGE_KEY = 'adm_notif_last_seen_at';
const AUTO_DISMISS_MS = 5000;
const SWIPE_DISMISS_PX = 80;

type ToastItem = { id: string; type: string; title: string; link: string | null };

// Animations & Real-time Phase 1 — the real gap the notification bell
// left open: the bell is pull-based (open the dropdown to see anything
// new), there was no push-style toast anywhere. This deliberately does
// NOT add a second poll — `trpc.notification.getNotifications` is the
// exact same query (same input, same 60s `refetchInterval`) the bell
// itself already runs; React Query dedupes identical query key+input
// across every component that calls `useQuery` with it, so mounting
// this hook here doesn't create a second network request or a second,
// out-of-sync timer — both components share one cache entry and one
// interval. New-since-last-poll is computed client-side via a
// localStorage watermark (an ISO/epoch timestamp of the newest
// notification this browser has already surfaced), not a second
// notifications-since-X endpoint — see BLOCKERS.md #244.
export function NotificationToastLayer() {
  const { data: session } = authClient.useSession();
  const { data } = trpc.notification.getNotifications.useQuery({ limit: 10, offset: 0 }, { enabled: !!session, refetchInterval: 60_000 });
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const lastSeenAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (!data || typeof window === 'undefined') return;

    if (lastSeenAtRef.current === null) {
      // First mount: read any watermark from a previous session. If
      // there isn't one (brand-new browser), start the watermark at
      // "now" so this doesn't dump a member's entire unread backlog as
      // a flood of toasts the moment they first load the app.
      const stored = window.localStorage.getItem(STORAGE_KEY);
      lastSeenAtRef.current = stored ? Number(stored) : Date.now();
    }

    const newlyArrived = data.notifications.filter((n) => !n.read && new Date(n.createdAt).getTime() > lastSeenAtRef.current!);
    if (newlyArrived.length > 0) {
      setToasts((prev) => [...newlyArrived.map((n) => ({ id: n.id, type: n.type, title: n.title, link: n.link })), ...prev].slice(0, 4));
    }

    const maxCreatedAt = data.notifications.reduce((max, n) => Math.max(max, new Date(n.createdAt).getTime()), lastSeenAtRef.current!);
    if (maxCreatedAt !== lastSeenAtRef.current) {
      lastSeenAtRef.current = maxCreatedAt;
      window.localStorage.setItem(STORAGE_KEY, String(maxCreatedAt));
    }
  }, [data]);

  const dismiss = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  if (!session || toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-[calc(1rem+var(--bottom-bar))] z-50 flex flex-col gap-2 sm:inset-x-auto sm:right-4 sm:w-80">
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onDismiss={() => dismiss(toast.id)} />
      ))}
    </div>
  );
}

function ToastCard({ toast, onDismiss }: { toast: ToastItem; onDismiss: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const [dragX, setDragX] = useState(0);
  const Icon = TYPE_ICON[toast.type] ?? Bell;

  const close = () => {
    setLeaving(true);
    window.setTimeout(onDismiss, 200);
  };

  useEffect(() => {
    const timer = window.setTimeout(close, AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- auto-dismiss timer set once per toast, not re-armed on every render
  }, []);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    setDragX(e.touches[0].clientX - touchStartX.current);
  };
  const onTouchEnd = () => {
    if (Math.abs(dragX) > SWIPE_DISMISS_PX) close();
    else setDragX(0);
    touchStartX.current = null;
  };

  const content = (
    <div className="flex items-start gap-2.5 p-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-gold" />
      <p className="min-w-0 flex-1 text-sm text-foreground">{toast.title}</p>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          close();
        }}
        aria-label="Dismiss notification"
        className="shrink-0 text-text-secondary hover:text-foreground"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );

  return (
    <div
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      style={{ transform: dragX ? `translateX(${dragX}px)` : undefined, opacity: dragX ? Math.max(0.3, 1 - Math.abs(dragX) / 200) : undefined }}
      className={`pointer-events-auto rounded-lg border border-border bg-card shadow-lg ring-1 ring-foreground/10 ${
        leaving ? 'animate-out fade-out-0 slide-out-to-right-8 duration-200' : 'animate-in fade-in-0 slide-in-from-bottom-4 duration-300'
      }`}
    >
      {toast.link ? (
        <Link href={toast.link} className="block hover:bg-muted/50" onClick={close}>
          {content}
        </Link>
      ) : (
        content
      )}
    </div>
  );
}
