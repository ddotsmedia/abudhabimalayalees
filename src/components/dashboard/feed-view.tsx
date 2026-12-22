'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Briefcase, Building2, Calendar, Megaphone, Newspaper, Sparkles, Tag, X } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { FEED_ITEM_TYPE_VALUES } from '@/server/db/schema/enums';

type FeedType = (typeof FEED_ITEM_TYPE_VALUES)[number];

// Hyper-Personalization Phase 3.3 task 5's own literal tab list
// (All/Jobs/Business/Events/Posts) — narrower than the real 6-value
// item_type set. 'classified'/'announcement' items are real, scored,
// and stored, and still appear under "All"; they just have no
// dedicated tab here, same "brief's own literal tab list is narrower
// than the real type set" precedent as Phase 3.1's own
// RecommendationsSection (3 tabs for a 4-type engine). See BLOCKERS.md.
const TABS: { key: FeedType | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'job', label: 'Jobs' },
  { key: 'business', label: 'Business' },
  { key: 'event', label: 'Events' },
  { key: 'post', label: 'Posts' },
];

const TYPE_ICONS: Record<FeedType, typeof Briefcase> = {
  job: Briefcase,
  business: Building2,
  event: Calendar,
  post: Newspaper,
  announcement: Megaphone,
  classified: Tag,
};

function formatRelativeTime(value: Date | string) {
  const diffMs = Date.now() - new Date(value).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

type FeedItem = {
  id: string;
  type: FeedType;
  itemId: string;
  score: number;
  reasons: string[];
  seenAt: string | Date | null;
  createdAt: string | Date;
  target: unknown;
};

function describeTarget(item: FeedItem): { href: string; title: string; subtitle: string | null; photo: string | null; actionLabel: string } {
  if (item.type === 'job') {
    const job = item.target as { id: string; title: string; company: string; area: string };
    return { href: `/jobs/${job.id}`, title: job.title, subtitle: `${job.company} · ${job.area}`, photo: null, actionLabel: 'View Job' };
  }
  if (item.type === 'business') {
    const business = item.target as { id: string; name: string; logoUrl: string | null; category: string };
    return { href: `/business-directory/${business.id}`, title: business.name, subtitle: business.category, photo: business.logoUrl, actionLabel: 'View Business' };
  }
  if (item.type === 'event') {
    const event = item.target as { id: string; title: string; startDate: string; city: string | null };
    return { href: `/events/${event.id}`, title: event.title, subtitle: event.city, photo: null, actionLabel: 'View Event' };
  }
  if (item.type === 'classified') {
    const listing = item.target as { id: string; title: string; price: number | null; uaeArea: string; photoUrls: string[] | null };
    return {
      href: `/classifieds/${listing.id}`,
      title: listing.title,
      subtitle: listing.price != null ? `AED ${listing.price} · ${listing.uaeArea}` : listing.uaeArea,
      photo: listing.photoUrls?.[0] ?? null,
      actionLabel: 'View Listing',
    };
  }
  // 'post' and 'announcement' both resolve to a `posts` row.
  const post = item.target as { id: string; title: string; slug: string; excerpt: string | null; featuredImage: string | null };
  return {
    href: `/news/${post.slug}`,
    title: post.title,
    subtitle: post.excerpt,
    photo: post.featuredImage,
    actionLabel: item.type === 'announcement' ? 'View Announcement' : 'Read Post',
  };
}

function FeedCard({ item, onDismiss }: { item: FeedItem; onDismiss: () => void }) {
  const { href, title, subtitle, photo, actionLabel } = describeTarget(item);
  const Icon = TYPE_ICONS[item.type];

  return (
    <Card className="relative rounded-lg shadow-sm ring-border">
      <button
        onClick={onDismiss}
        aria-label="Dismiss"
        className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full text-text-secondary hover:bg-background hover:text-foreground"
      >
        <X className="size-4" />
      </button>
      <CardContent className="flex flex-col gap-2 py-5">
        <div className="flex items-center gap-3 pr-6">
          <div className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gold/10 text-gold">
            {photo ? <Image src={photo} alt={title} fill sizes="44px" className="object-cover" /> : <Icon className="size-5" strokeWidth={1.75} />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-heading text-sm font-semibold text-gold-foreground">{title}</p>
            {subtitle && <p className="truncate text-xs text-text-secondary">{subtitle}</p>}
          </div>
          <span className="shrink-0 text-xs text-text-secondary">{formatRelativeTime(item.createdAt)}</span>
        </div>

        {item.reasons.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {item.reasons.map((reason) => (
              <span key={reason} className="rounded-full border border-gold/30 bg-gold/10 px-2 py-0.5 text-[0.65rem] font-medium text-foreground/90">
                {reason}
              </span>
            ))}
          </div>
        )}

        <Button size="sm" render={<Link href={href} />} className="mt-1 w-fit bg-gold text-gold-foreground hover:bg-gold/85">
          {actionLabel}
        </Button>
      </CardContent>
    </Card>
  );
}

export function FeedView() {
  const [tab, setTab] = useState<FeedType | 'all'>('all');
  // Re-prompted testing checklist's own "click dismiss on card ->
  // removed from feed" — client-side-only, unlike Recommendations'
  // persisted dismiss. feed_items has no `dismissed` column by design
  // (Hyper-Personalization Phase 3.3's own schema comment: the feed is
  // a fresh daily digest a member doesn't durably prune, and tomorrow's
  // regenerate is free to drop/resurface items on its own). A Set of
  // locally-hidden ids satisfies the literal UI behavior without
  // fighting that design or adding a migration for it.
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // tRPC/React Query's own `useInfiniteQuery` (cursor input, see
  // feed.ts's own comment on why) accumulates pages internally under
  // `data.pages` — no manual accumulator `useState`/effect needed the
  // way a plain `useQuery` would require, which also sidesteps this
  // app's eslint config rejecting `setState` calls inside effects
  // (same wall Phase 8.1/8.3 already hit elsewhere). Switching `tab`
  // changes the query's input/key, so React Query resets to a fresh
  // page 1 automatically — no manual reset needed either.
  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage } = trpc.feed.getPersonalizedFeed.useInfiniteQuery(
    { type: tab === 'all' ? undefined : tab },
    { getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined, initialCursor: 1 }
  );

  const markSeen = trpc.feed.markSeen.useMutation();
  const items = (data?.pages.flatMap((p) => p.items) ?? []).filter((i) => !dismissedIds.has(i.id)) as FeedItem[];

  // Marks each newly-loaded, not-yet-seen card seen once it's actually
  // fetched — same "mark on render, not on click" reasoning as
  // RecommendationsSection's own identical effect (a pure side call to
  // an external mutation, not a local `setState`, so this doesn't trip
  // the same lint rule the accumulator above would have).
  useEffect(() => {
    if (!data) return;
    const unseenIds = data.pages.flatMap((p) => p.items).filter((i) => !i.seenAt).map((i) => i.id);
    if (unseenIds.length > 0) markSeen.mutate({ ids: unseenIds });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // Task 5's real "infinite scroll" — a sentinel div at the bottom of
  // the list triggers the next page once it enters the viewport,
  // instead of a manual "Load more" click.
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasNextPage || isFetchingNextPage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) fetchNextPage();
      },
      { rootMargin: '200px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10 sm:px-6">
      <div className="flex items-center gap-2">
        <Sparkles className="size-5 text-gold" />
        <h1 className="font-heading text-2xl font-semibold text-foreground">Your Feed</h1>
      </div>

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
        <div className="flex flex-col gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-lg" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-16 text-center">
          <Sparkles className="size-8 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">
            Nothing in your feed yet &mdash; complete more of your profile to improve matching, or check back after
            tomorrow&apos;s refresh.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {items.map((item) => (
            <FeedCard key={item.id} item={item} onDismiss={() => setDismissedIds((prev) => new Set(prev).add(item.id))} />
          ))}
          <div ref={sentinelRef} className="h-1" />
          {isFetchingNextPage && (
            <div className="flex flex-col gap-4">
              <Skeleton className="h-28 rounded-lg" />
            </div>
          )}
          {!hasNextPage && items.length > 0 && <p className="py-4 text-center text-sm text-text-secondary">You&apos;re all caught up.</p>}
        </div>
      )}
    </div>
  );
}
