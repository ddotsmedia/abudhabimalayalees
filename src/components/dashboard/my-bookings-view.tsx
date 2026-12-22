'use client';

import Link from 'next/link';
import { CalendarCheck } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { buildGoogleCalendarUrl, buildIcsContent } from '@/lib/calendar-links';

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-gold/15 text-gold-text',
  confirmed: 'bg-success/15 text-success',
  completed: 'bg-muted text-text-secondary',
  cancelled: 'bg-error/15 text-error',
};

function formatTimeLabel(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

// Business Directory Phase 2.3 task 5's own literal
// "/dashboard/my-bookings" — unbriefed but necessary
// (`booking.getMyBookings`) since nothing before this phase let a
// member see their own bookings across every business.
export function MyBookingsView() {
  const { data: bookings, isLoading } = trpc.booking.getMyBookings.useQuery();
  const utils = trpc.useUtils();
  const cancelBooking = trpc.booking.cancelBooking.useMutation({ onSuccess: () => utils.booking.getMyBookings.invalidate() });

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="font-heading text-2xl font-semibold text-gold-foreground sm:text-3xl">My Bookings</h1>
      <p className="mt-1 text-text-secondary">Everything you&apos;ve booked with local businesses.</p>

      <div className="mt-6 flex flex-col gap-3">
        {isLoading ? (
          <Skeleton className="h-24 rounded-lg" />
        ) : !bookings || bookings.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <CalendarCheck className="size-10 text-text-secondary" strokeWidth={1.5} />
            <p className="text-text-secondary">No bookings yet.</p>
            <Button render={<Link href="/business-directory" />} className="bg-gold text-gold-foreground hover:bg-gold/85">
              Browse businesses
            </Button>
          </div>
        ) : (
          bookings.map((b) => {
            const start = new Date(`${b.bookingDate}T${b.startTime}+04:00`);
            const end = new Date(`${b.bookingDate}T${b.endTime}+04:00`);
            const event = { title: `${b.serviceName} at ${b.businessName}`, description: `Confirmation #${b.bookingConfirmationNumber}`, location: b.businessName, start, end };

            return (
              <div key={b.id} className="rounded-lg border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link href={`/business-directory/${b.businessId}`} className="font-medium text-foreground hover:underline">
                      {b.serviceName} — {b.businessName}
                    </Link>
                    <p className="text-sm text-text-secondary">
                      {new Date(`${b.bookingDate}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} at {formatTimeLabel(b.startTime)}
                    </p>
                    <p className="text-xs text-text-secondary">#{b.bookingConfirmationNumber}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_COLORS[b.status]}`}>{b.status}</span>
                </div>

                {(b.status === 'pending' || b.status === 'confirmed') && (
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <a href={buildGoogleCalendarUrl(event)} target="_blank" rel="noopener noreferrer" className="text-xs text-gold hover:underline">
                      Add to Google Calendar
                    </a>
                    <a
                      href={`data:text/calendar;charset=utf-8,${encodeURIComponent(buildIcsContent(event, b.id))}`}
                      download={`${b.bookingConfirmationNumber}.ics`}
                      className="text-xs text-gold hover:underline"
                    >
                      Download .ics
                    </a>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={cancelBooking.isPending}
                      onClick={() => {
                        if (confirm('Cancel this booking?')) cancelBooking.mutate({ id: b.id });
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
