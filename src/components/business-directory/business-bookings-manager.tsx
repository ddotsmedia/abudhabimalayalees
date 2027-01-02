'use client';

import Link from 'next/link';
import { CalendarCheck } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

type MyBusiness = { id: string; name: string };
type Booking = {
  id: string;
  serviceName: string;
  memberName: string;
  bookingDate: string;
  startTime: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  bookingConfirmationNumber: string;
  customerNotes: string | null;
};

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

function formatDateHeading(dateStr: string): string {
  return new Date(`${dateStr}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

// Business Directory Phase 2.3 task 5 — "calendar view of all
// bookings." Grouped-by-date sections (an agenda view), not a
// month-grid — same "no calendar UI library anywhere in this app"
// constraint noted on the booking calendar itself (Business Directory
// Phase 2.2).
function groupByDate(bookings: Booking[]): [string, Booking[]][] {
  const map = new Map<string, Booking[]>();
  for (const b of bookings) {
    const list = map.get(b.bookingDate) ?? [];
    list.push(b);
    map.set(b.bookingDate, list);
  }
  return Array.from(map.entries());
}

// Business Directory Phase 2.3 — replaces Business Directory Phase
// 2.2's `updateBookingStatus` with the three lifecycle mutations
// (`booking.confirmBooking`/`completeBooking`/`cancelBooking`) that
// also send the notifications task 3 requires — see BLOCKERS.md for why
// the old plain status-flip mutation was removed rather than kept
// alongside these.
function BusinessBookingsSection({ business }: { business: MyBusiness }) {
  const utils = trpc.useUtils();
  const { data: bookings, isLoading } = trpc.businesses.getServiceBookings.useQuery({ businessId: business.id });
  const invalidate = () => utils.businesses.getServiceBookings.invalidate({ businessId: business.id });
  const confirmBooking = trpc.booking.confirmBooking.useMutation({ onSuccess: invalidate });
  const completeBooking = trpc.booking.completeBooking.useMutation({ onSuccess: invalidate });
  const cancelBooking = trpc.booking.cancelBooking.useMutation({ onSuccess: invalidate });
  const isPending = confirmBooking.isPending || completeBooking.isPending || cancelBooking.isPending;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <h2 className="font-heading text-lg font-semibold text-foreground">{business.name}</h2>
      {isLoading ? (
        <Skeleton className="h-16 rounded-lg" />
      ) : !bookings || bookings.length === 0 ? (
        <p className="text-sm text-text-secondary">No bookings yet.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {groupByDate(bookings as Booking[]).map(([date, dayBookings]) => (
            <div key={date}>
              <p className="mb-2 text-sm font-medium text-text-secondary">{formatDateHeading(date)}</p>
              <div className="flex flex-col gap-2">
                {dayBookings.map((b) => (
                  <div key={b.id} className="flex flex-col gap-2 rounded-lg border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        {formatTimeLabel(b.startTime)} &middot; {b.serviceName} &middot; {b.memberName}
                      </p>
                      <p className="text-xs text-text-secondary">
                        #{b.bookingConfirmationNumber}
                        {b.customerNotes ? ` — ${b.customerNotes}` : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_COLORS[b.status]}`}>{b.status}</span>
                      {b.status === 'pending' && (
                        <Button size="sm" disabled={isPending} onClick={() => confirmBooking.mutate({ id: b.id })} className="bg-gold text-gold-foreground hover:bg-gold/85">
                          Confirm
                        </Button>
                      )}
                      {(b.status === 'pending' || b.status === 'confirmed') && (
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={isPending}
                          onClick={() => {
                            const reason = window.prompt('Reason for cancelling (optional):') ?? undefined;
                            cancelBooking.mutate({ id: b.id, reason: reason || undefined });
                          }}
                        >
                          Cancel
                        </Button>
                      )}
                      {b.status === 'confirmed' && (
                        <Button size="sm" variant="outline" disabled={isPending} onClick={() => completeBooking.mutate({ id: b.id })}>
                          Mark Completed
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function BusinessBookingsManager() {
  const { data: myBusinesses, isLoading } = trpc.businesses.getMyBusinesses.useQuery();

  if (isLoading) return <Skeleton className="h-32 rounded-lg" />;

  const businesses = (myBusinesses as MyBusiness[] | undefined) ?? [];

  if (businesses.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-8 text-center shadow-sm">
        <CalendarCheck className="size-8 text-text-secondary" strokeWidth={1.5} />
        <p className="text-text-secondary">You don&apos;t have any registered businesses yet.</p>
        <Button render={<Link href="/business-register" />} className="bg-gold text-gold-foreground hover:bg-gold/85">
          Register a business
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {businesses.map((business) => (
        <BusinessBookingsSection key={business.id} business={business} />
      ))}
    </div>
  );
}
