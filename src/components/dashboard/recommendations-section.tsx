'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Briefcase, Building2, CalendarDays, Sparkles, UserRound, X } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatEventDate } from '@/components/events/event-card';

const TABS = [
  { key: 'job' as const, label: 'Jobs', icon: Briefcase },
  { key: 'business' as const, label: 'Businesses', icon: Building2 },
  { key: 'connection' as const, label: 'People', icon: UserRound },
  { key: 'event' as const, label: 'Events', icon: CalendarDays },
];

type TabKey = (typeof TABS)[number]['key'];

export function RecommendationsSection() {
  const [tab, setTab] = useState<TabKey>('job');
  const [page, setPage] = useState(1);
  const utils = trpc.useUtils();

  const { data, isLoading } = trpc.members.getRecommendations.useQuery({ type: tab, page });

  const dismiss = trpc.members.dismissRecommendation.useMutation({
    onSuccess: () => utils.members.getRecommendations.invalidate(),
  });
  const markSeen = trpc.members.markRecommendationSeen.useMutation();

  // Mark each newly-loaded, not-yet-seen card seen once it's actually
  // rendered in front of the member — not on dismiss/click, which would
  // miss every card they simply scrolled past without acting on.
  useEffect(() => {
    if (!data) return;
    for (const item of data.items) {
      if (!item.seen) markSeen.mutate({ recommendationId: item.id });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  return (
    <div>
      <div className="flex items-center gap-2">
        <Sparkles className="size-5 text-gold" />
        <h2 className="font-heading text-lg font-semibold text-foreground">Recommended for You</h2>
      </div>

      <div className="mt-4 flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => {
              setTab(key);
              setPage(1);
            }}
            className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
              tab === key ? 'border-gold text-foreground' : 'border-transparent text-text-secondary hover:text-foreground'
            }`}
          >
            <Icon className="size-4" />
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-lg" />
            ))}
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-12 text-center">
            <Sparkles className="size-8 text-text-secondary" strokeWidth={1.5} />
            <p className="text-text-secondary">
              No {TABS.find((t) => t.key === tab)?.label.toLowerCase()} recommendations yet — complete more of your profile to
              improve matching.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {data.items.map((item) => (
                <RecommendationCard key={item.id} item={item} onDismiss={() => dismiss.mutate({ recommendationId: item.id })} />
              ))}
            </div>

            {(page > 1 || data.hasMore) && (
              <div className="mt-6 flex items-center justify-center gap-3">
                <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                  Previous
                </Button>
                <span className="text-sm text-text-secondary">Page {page}</span>
                <Button variant="outline" disabled={!data.hasMore} onClick={() => setPage((p) => p + 1)}>
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

type RecommendationItem = {
  id: string;
  type: 'job' | 'business' | 'connection' | 'event';
  targetId: string;
  score: number;
  reasons: string[];
  seen: boolean;
  target: unknown;
};

function RecommendationCard({ item, onDismiss }: { item: RecommendationItem; onDismiss: () => void }) {
  const { href, title, subtitle, photo } = describeTarget(item);

  return (
    <Card className="relative rounded-lg shadow-sm ring-border">
      <button
        onClick={onDismiss}
        aria-label="Dismiss recommendation"
        className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full text-text-secondary hover:bg-background hover:text-foreground"
      >
        <X className="size-4" />
      </button>
      <CardContent className="flex flex-col gap-2 py-5">
        <div className="flex items-center gap-3">
          <div className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gold/10 text-gold">
            {photo ? (
              <Image src={photo} alt={title} fill sizes="44px" className="object-cover" />
            ) : item.type === 'job' ? (
              <Briefcase className="size-5" strokeWidth={1.75} />
            ) : item.type === 'business' ? (
              <Building2 className="size-5" strokeWidth={1.75} />
            ) : item.type === 'event' ? (
              <CalendarDays className="size-5" strokeWidth={1.75} />
            ) : (
              <UserRound className="size-5" strokeWidth={1.75} />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate font-heading text-sm font-semibold text-gold-foreground">{title}</p>
            {subtitle && <p className="truncate text-xs text-text-secondary">{subtitle}</p>}
          </div>
        </div>

        <span className="w-fit rounded-full border border-gold/30 bg-gold/10 px-2 py-0.5 text-[0.65rem] font-medium text-foreground/90">
          {item.score}% match
        </span>

        {item.reasons.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {item.reasons.map((reason) => (
              <span key={reason} className="rounded-full bg-background px-2 py-0.5 text-[0.65rem] text-text-secondary">
                {reason}
              </span>
            ))}
          </div>
        )}

        <Button size="sm" render={<Link href={href} />} className="mt-1 w-fit bg-gold text-gold-foreground hover:bg-gold/85">
          {item.type === 'connection' ? 'View Profile' : item.type === 'event' ? 'View Event' : `View ${item.type === 'job' ? 'Job' : 'Business'}`}
        </Button>
      </CardContent>
    </Card>
  );
}

function describeTarget(item: RecommendationItem): { href: string; title: string; subtitle: string | null; photo: string | null } {
  if (item.type === 'job') {
    const job = item.target as { id: string; title: string; company: string; area: string };
    return { href: `/jobs/${job.id}`, title: job.title, subtitle: `${job.company} · ${job.area}`, photo: null };
  }
  if (item.type === 'business') {
    const business = item.target as { id: string; name: string; logoUrl: string | null; category: string };
    return { href: `/business-directory/${business.id}`, title: business.name, subtitle: business.category, photo: business.logoUrl };
  }
  if (item.type === 'event') {
    const event = item.target as { id: string; title: string; startDate: string | Date; city: string | null };
    const dateAndCity = [formatEventDate(event.startDate), event.city].filter(Boolean).join(' · ');
    return { href: `/events/${event.id}`, title: event.title, subtitle: dateAndCity || null, photo: null };
  }
  // connection
  const member = item.target as { id: string; name: string; photo: string | null; occupation: string | null; profileHandle: string | null };
  return {
    href: member.profileHandle ? `/${member.profileHandle}` : `/directory/${member.id}`,
    title: member.name,
    subtitle: member.occupation,
    photo: member.photo,
  };
}
