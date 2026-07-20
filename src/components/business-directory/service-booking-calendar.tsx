'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarDays } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { authClient } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { CardCarousel } from '@/components/directory/card-carousel';
import { buildGoogleCalendarUrl, buildIcsContent } from '@/lib/calendar-links';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toDateString(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function formatTimeLabel(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

// Business Directory Phase 2.2 task 3 — "30-day view" calendar. A
// horizontally-scrolling strip of the next 30 real calendar dates
// (reusing `CardCarousel`'s scroll-snap, same mobile-first "swipe
// through cards" precedent as Business Directory Phase 1.4's photo
// gallery), not a month-grid — no calendar UI library exists anywhere
// in this app, and a full month view is a bigger investment than this
// task's own wording implies.
export function ServiceBookingCalendar({
  serviceId,
  businessId,
  serviceName,
  businessName,
  businessArea,
}: {
  serviceId: string;
  businessId: string;
  serviceName: string;
  businessName: string;
  businessArea: string | null;
}) {
  const { data: session } = authClient.useSession();
  const utils = trpc.useUtils();

  const dates = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 30 }, (_, i) => {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      return { dateStr: toDateString(d), day: d.getDate(), dayLabel: DAY_LABELS[d.getDay()] };
    });
  }, []);

  const [selectedDate, setSelectedDate] = useState(dates[0]!.dateStr);
  const [confirmed, setConfirmed] = useState<{ startTime: string; id: string; bookingConfirmationNumber: string } | null>(null);

  const { data, isLoading } = trpc.businesses.getAvailableSlots.useQuery({ serviceId, date: selectedDate });
  const bookService = trpc.members.bookService.useMutation({
    onSuccess: (result, variables) => {
      setConfirmed({ startTime: variables.startTime, id: result.id, bookingConfirmationNumber: result.bookingConfirmationNumber });
      utils.businesses.getAvailableSlots.invalidate({ serviceId, date: selectedDate });
    },
  });

  return (
    <div className="mt-4 rounded-lg border border-border bg-card p-6">
      <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
        <CalendarDays className="size-5 text-gold" strokeWidth={1.75} />
        Book This Service
      </h2>

      <div className="mt-4">
        <CardCarousel>
          {dates.map((d) => (
            <button
              key={d.dateStr}
              type="button"
              onClick={() => {
                setSelectedDate(d.dateStr);
                setConfirmed(null);
              }}
              className={`flex w-14 shrink-0 snap-start flex-col items-center gap-0.5 rounded-lg border p-2 text-center ${
                selectedDate === d.dateStr ? 'border-gold bg-gold/10 text-gold' : 'border-border bg-background text-foreground'
              }`}
            >
              <span className="text-xs text-text-secondary">{d.dayLabel}</span>
              <span className="font-heading text-lg font-semibold">{d.day}</span>
            </button>
          ))}
        </CardCarousel>
      </div>

      <div className="mt-4">
        {isLoading ? (
          <Skeleton className="h-32 rounded-lg" />
        ) : !data || data.slots.length === 0 ? (
          <p className="py-8 text-center text-sm text-text-secondary">Not available on this day.</p>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {data.slots.map((slot) => (
              <Button
                key={slot.startTime}
                type="button"
                disabled={slot.isBooked || bookService.isPending}
                onClick={() => {
                  if (!session?.user) return;
                  bookService.mutate({ serviceId, bookingDate: selectedDate, startTime: slot.startTime.slice(0, 5) });
                }}
                render={
                  !session?.user && !slot.isBooked ? (
                    <Link href={`/login?redirect=/business-directory/${businessId}/service/${serviceId}`} />
                  ) : undefined
                }
                className={
                  slot.isBooked
                    ? 'cursor-not-allowed bg-error/15 text-error hover:bg-error/15'
                    : 'bg-success/15 text-success hover:bg-success/25'
                }
              >
                {formatTimeLabel(slot.startTime)}
              </Button>
            ))}
          </div>
        )}
      </div>

      {confirmed && (
        <div className="mt-4 rounded-lg bg-success/10 p-3 text-sm text-success">
          <p>
            Booked {formatTimeLabel(confirmed.startTime + ':00')} on {new Date(`${selectedDate}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}.
            The business will confirm your booking. Confirmation #{confirmed.bookingConfirmationNumber}.
          </p>
          {/* Task 4's "optional MVP" calendar integration. */}
          <div className="mt-2 flex flex-wrap gap-3">
            <a
              href={buildGoogleCalendarUrl({
                title: `${serviceName} at ${businessName}`,
                description: `Confirmation #${confirmed.bookingConfirmationNumber}`,
                location: businessArea ?? businessName,
                start: new Date(`${selectedDate}T${confirmed.startTime}:00+04:00`),
                end: new Date(`${selectedDate}T${confirmed.startTime}:00+04:00`),
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-success underline"
            >
              Add to Google Calendar
            </a>
            <a
              href={`data:text/calendar;charset=utf-8,${encodeURIComponent(
                buildIcsContent(
                  {
                    title: `${serviceName} at ${businessName}`,
                    description: `Confirmation #${confirmed.bookingConfirmationNumber}`,
                    location: businessArea ?? businessName,
                    start: new Date(`${selectedDate}T${confirmed.startTime}:00+04:00`),
                    end: new Date(`${selectedDate}T${confirmed.startTime}:00+04:00`),
                  },
                  confirmed.id
                )
              )}`}
              download={`${confirmed.bookingConfirmationNumber}.ics`}
              className="text-xs text-success underline"
            >
              Download .ics
            </a>
          </div>
        </div>
      )}
      {bookService.error && <p className="mt-2 text-sm text-error">{bookService.error.message}</p>}
    </div>
  );
}
