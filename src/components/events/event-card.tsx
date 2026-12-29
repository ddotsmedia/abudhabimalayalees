import Link from 'next/link';
import { CalendarDays, MapPin, Wallet } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { formatDate } from '@/lib/date-utils';
import { BookmarkButton } from '@/components/bookmarks/bookmark-button';

export const EVENT_CATEGORY_LABELS: Record<string, string> = {
  cultural: 'Cultural',
  religious: 'Religious',
  social: 'Social',
  educational: 'Educational',
  sports: 'Sports',
  charity: 'Charity',
  networking: 'Professional networking',
  other: 'Other',
};

// Top 5 Priority Technologies session -- was a raw `toLocaleDateString`
// call; now goes through the shared date-fns-backed `formatDate`
// (src/lib/date-utils.ts), same "Mon, 3 Aug 2026" shape as before.
export function formatEventDate(startDate: string | Date) {
  return formatDate(startDate, 'EEE, d MMM yyyy');
}

export function formatEventPrice(event: { isFree: boolean; priceAmount: string | null; priceCurrency: string | null }) {
  if (event.isFree || !event.priceAmount) return 'Free';
  return `${event.priceCurrency ?? 'AED'} ${Number(event.priceAmount).toLocaleString()}`;
}

type EventCardData = {
  id: string;
  title: string;
  shortDescription: string | null;
  category: string;
  startDate: string | Date;
  venue: string | null;
  city: string | null;
  featuredImage: string | null;
  isFree: boolean;
  priceAmount: string | null;
  priceCurrency: string | null;
};

export function EventCard({ event }: { event: EventCardData }) {
  return (
    <div className="relative h-full">
      <BookmarkButton contentType="event" contentId={event.id} />
      <Link href={`/events/${event.id}`}>
        <Card className="h-full overflow-hidden rounded-lg shadow-sm ring-border transition-transform hover:-translate-y-0.5 hover:shadow-md">
          {event.featuredImage ? (
            // eslint-disable-next-line @next/next/no-img-element -- local/hotlinked source, no configured image domain to optimize against
            <img src={event.featuredImage} alt={event.title} loading="lazy" className="aspect-video w-full object-cover" />
          ) : (
            <div className="flex aspect-video w-full items-center justify-center bg-gold/10 text-gold">
              <CalendarDays className="size-8" strokeWidth={1.5} />
            </div>
          )}
          <CardContent className="flex flex-col gap-2 py-4">
            <span className="w-fit rounded-full bg-muted px-2 py-0.5 text-xs text-text-secondary">
              {EVENT_CATEGORY_LABELS[event.category] ?? event.category}
            </span>
            <p className="line-clamp-2 font-heading text-base font-semibold text-foreground">{event.title}</p>
            <span className="flex items-center gap-1.5 text-xs text-text-secondary">
              <CalendarDays className="size-3.5" />
              {formatEventDate(event.startDate)}
            </span>
            {(event.venue || event.city) && (
              <span className="flex items-center gap-1.5 text-xs text-text-secondary">
                <MapPin className="size-3.5" />
                {[event.venue, event.city].filter(Boolean).join(', ')}
              </span>
            )}
            <span className="flex items-center gap-1.5 text-xs font-medium text-gold">
              <Wallet className="size-3.5" />
              {formatEventPrice(event)}
            </span>
          </CardContent>
        </Card>
      </Link>
    </div>
  );
}
