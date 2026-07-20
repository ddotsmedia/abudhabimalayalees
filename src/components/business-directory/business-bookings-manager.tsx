'use client';

import Link from 'next/link';
import { CalendarCheck } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

type MyBusiness = { id: string; name: string };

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

// Business Directory Phase 2.2 task 4's own verify step — "business
// sees booking in dashboard" — unbriefed but necessary since nothing in
// task 2's own procedure list returns a business's bookings.
function BusinessBookingsSection({ business }: { business: MyBusiness }) {
  const utils = trpc.useUtils();
  const { data: bookings, isLoading } = trpc.businesses.getServiceBookings.useQuery({ businessId: business.id });
  const updateStatus = trpc.businesses.updateBookingStatus.useMutation({
    onSuccess: () => utils.businesses.getServiceBookings.invalidate({ businessId: business.id }),
  });

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <h2 className="font-heading text-lg font-semibold text-foreground">{business.name}</h2>
      {isLoading ? (
        <Skeleton className="h-16 rounded-lg" />
      ) : !bookings || bookings.length === 0 ? (
        <p className="text-sm text-text-secondary">No bookings yet.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {bookings.map((b) => (
            <div key={b.id} className="flex flex-col gap-2 rounded-lg border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">
                  {b.serviceName} &middot; {b.memberName}
                </p>
                <p className="text-xs text-text-secondary">
                  {new Date(`${b.bookingDate}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} at {formatTimeLabel(b.startTime)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_COLORS[b.status]}`}>{b.status}</span>
                {b.status === 'pending' && (
                  <Button size="sm" onClick={() => updateStatus.mutate({ id: b.id, status: 'confirmed' })} className="bg-gold text-foreground hover:bg-gold/85">
                    Confirm
                  </Button>
                )}
                {(b.status === 'pending' || b.status === 'confirmed') && (
                  <Button size="sm" variant="destructive" onClick={() => updateStatus.mutate({ id: b.id, status: 'cancelled' })}>
                    Cancel
                  </Button>
                )}
                {b.status === 'confirmed' && (
                  <Button size="sm" variant="outline" onClick={() => updateStatus.mutate({ id: b.id, status: 'completed' })}>
                    Mark Completed
                  </Button>
                )}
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
        <Button render={<Link href="/business-register" />} className="bg-gold text-foreground hover:bg-gold/85">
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
