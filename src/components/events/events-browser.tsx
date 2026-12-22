'use client';

import { useState } from 'react';
import { CalendarX } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EventCard } from '@/components/events/event-card';

export function EventsBrowser() {
  const [when, setWhen] = useState<'upcoming' | 'past'>('upcoming');
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching } = trpc.events.list.useQuery({ page, when });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-8 flex gap-2">
        <Button
          variant={when === 'upcoming' ? 'default' : 'outline'}
          className={when === 'upcoming' ? 'bg-gold text-gold-foreground hover:bg-gold/85' : ''}
          onClick={() => {
            setWhen('upcoming');
            setPage(1);
          }}
        >
          Upcoming
        </Button>
        <Button
          variant={when === 'past' ? 'default' : 'outline'}
          className={when === 'past' ? 'bg-gold text-gold-foreground hover:bg-gold/85' : ''}
          onClick={() => {
            setWhen('past');
            setPage(1);
          }}
        >
          Past events
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-lg" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <CalendarX className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">
            {when === 'upcoming' ? 'No upcoming events scheduled yet.' : 'No past events on record.'}
          </p>
        </div>
      ) : (
        <>
          <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 ${isFetching ? 'opacity-60' : ''}`}>
            {data.items.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>

          {data.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                Previous
              </Button>
              <span className="text-sm text-text-secondary">
                Page {data.page} of {data.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
