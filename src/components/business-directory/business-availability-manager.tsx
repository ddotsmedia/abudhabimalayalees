'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CalendarClock } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

const DAYS = [
  { value: 0, label: 'Sun' },
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
];

type MyBusiness = { id: string; name: string };
type MyService = { id: string; name: string };
type DayRow = { dayOfWeek: number; isOpen: boolean; startTime: string; endTime: string };

function defaultRows(existing: { dayOfWeek: number; startTime: string; endTime: string; isAvailable: boolean }[]): DayRow[] {
  return DAYS.map((d) => {
    const found = existing.find((e) => e.dayOfWeek === d.value);
    return {
      dayOfWeek: d.value,
      isOpen: found?.isAvailable ?? false,
      startTime: found?.startTime.slice(0, 5) ?? '09:00',
      endTime: found?.endTime.slice(0, 5) ?? '17:00',
    };
  });
}

// Business Directory Phase 2.2 task 4 — "matrix (services x days),
// bulk set hours per service." One row of controls per service (the
// "matrix" is services stacked vertically, each with its own 7-day
// row) rather than a single giant services-by-days grid — clearer on a
// mobile-first single-column layout than a 7-wide table would be.
// `ServiceAvailabilityForm` only ever mounts once `getServiceAvailability`
// has resolved (see the wrapper below), initializing its state directly
// from that data at mount time — same restructuring this codebase's
// eslint-plugin-react-hooks config already forced on `ReviewForm`
// (Classifieds Phase 8.2) rather than syncing existing-data-into-state
// via a `useEffect`.
function ServiceAvailabilityForm({
  service,
  existing,
}: {
  service: MyService;
  existing: { dayOfWeek: number; startTime: string; endTime: string; isAvailable: boolean }[];
}) {
  const utils = trpc.useUtils();
  const [rows, setRows] = useState<DayRow[]>(() => defaultRows(existing));
  const setAvailability = trpc.businesses.setServiceAvailability.useMutation({
    onSuccess: () => utils.businesses.getServiceAvailability.invalidate({ serviceId: service.id }),
  });

  const updateRow = (dayOfWeek: number, patch: Partial<DayRow>) => {
    setRows((prev) => prev.map((r) => (r.dayOfWeek === dayOfWeek ? { ...r, ...patch } : r)));
  };

  const onSave = () => {
    setAvailability.mutate({
      serviceId: service.id,
      days: rows.filter((r) => r.isOpen).map((r) => ({ dayOfWeek: r.dayOfWeek, startTime: r.startTime, endTime: r.endTime, isAvailable: true })),
    });
  };

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-background p-4">
      <p className="font-medium text-foreground">{service.name}</p>
      <div className="flex flex-col gap-2">
        {rows.map((r) => (
          <div key={r.dayOfWeek} className="flex flex-wrap items-center gap-2">
            <Label className="w-16 shrink-0">
              <Checkbox checked={r.isOpen} onCheckedChange={(c) => updateRow(r.dayOfWeek, { isOpen: c === true })} />
              {DAYS[r.dayOfWeek]!.label}
            </Label>
            <Input
              type="time"
              value={r.startTime}
              disabled={!r.isOpen}
              onChange={(e) => updateRow(r.dayOfWeek, { startTime: e.target.value })}
              className="h-8 w-28 text-sm"
            />
            <span className="text-text-secondary">to</span>
            <Input
              type="time"
              value={r.endTime}
              disabled={!r.isOpen}
              onChange={(e) => updateRow(r.dayOfWeek, { endTime: e.target.value })}
              className="h-8 w-28 text-sm"
            />
          </div>
        ))}
      </div>
      {setAvailability.error && <p className="text-sm text-error">{setAvailability.error.message}</p>}
      <Button size="sm" disabled={setAvailability.isPending} onClick={onSave} className="w-fit bg-gold text-gold-foreground hover:bg-gold/85">
        {setAvailability.isPending ? 'Saving...' : 'Save hours'}
      </Button>
    </div>
  );
}

function ServiceAvailabilityRow({ service }: { service: MyService }) {
  const { data: existing, isLoading } = trpc.businesses.getServiceAvailability.useQuery({ serviceId: service.id });
  if (isLoading || !existing) return <Skeleton className="h-24 rounded-lg" />;
  return <ServiceAvailabilityForm service={service} existing={existing} />;
}

function BusinessAvailabilitySection({ business }: { business: MyBusiness }) {
  const { data: myServices, isLoading } = trpc.businesses.getMyServices.useQuery({ businessId: business.id });

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <h2 className="font-heading text-lg font-semibold text-foreground">{business.name}</h2>
      {isLoading ? (
        <Skeleton className="h-16 rounded-lg" />
      ) : !myServices || myServices.length === 0 ? (
        <p className="text-sm text-text-secondary">
          No services yet.{' '}
          <Link href="/business-settings/services" className="text-gold hover:underline">
            Add one first &rarr;
          </Link>
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {(myServices as MyService[]).map((svc) => (
            <ServiceAvailabilityRow key={svc.id} service={svc} />
          ))}
        </div>
      )}
    </div>
  );
}

export function BusinessAvailabilityManager() {
  const { data: myBusinesses, isLoading } = trpc.businesses.getMyBusinesses.useQuery();

  if (isLoading) return <Skeleton className="h-32 rounded-lg" />;

  const businesses = (myBusinesses as MyBusiness[] | undefined) ?? [];

  if (businesses.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-8 text-center shadow-sm">
        <CalendarClock className="size-8 text-text-secondary" strokeWidth={1.5} />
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
        <BusinessAvailabilitySection key={business.id} business={business} />
      ))}
    </div>
  );
}
