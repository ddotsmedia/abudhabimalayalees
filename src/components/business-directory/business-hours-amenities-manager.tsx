'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Clock, Plus, Trash2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { AMENITY_LABELS, AMENITY_VALUES, type Amenity } from '@/lib/business-amenities';
import { DAY_KEYS, type DayKey, type StructuredHours } from '@/lib/business-hours';

const DAY_LABELS: Record<DayKey, string> = {
  sun: 'Sunday',
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
};

const MAX_RANGES_PER_DAY = 3;

type MyBusiness = {
  id: string;
  name: string;
  amenities: string[] | null;
  structuredHours: StructuredHours | null;
};

// Advanced Business Directory Listing Page -- the owner-facing form
// behind `updateMyBusiness`'s new `amenities`/`structuredHours` inputs.
// Same "list every owned business, one card per business" pattern as
// every other manager on /business-settings (BusinessAboutManager,
// BusinessSocialLinksManager) -- `getMyBusinesses`'s own full-row select
// already carries both new columns, no separate getter needed.
function HoursAmenitiesForm({ business }: { business: MyBusiness }) {
  const utils = trpc.useUtils();
  const [amenities, setAmenities] = useState<Amenity[]>((business.amenities ?? []) as Amenity[]);
  const [hours, setHours] = useState<StructuredHours>(business.structuredHours ?? {});

  const update = trpc.businesses.updateMyBusiness.useMutation({
    onSuccess: () => utils.businesses.getMyBusinesses.invalidate(),
  });

  function toggleAmenity(a: Amenity) {
    setAmenities((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  }

  function toggleDayClosed(day: DayKey, closed: boolean) {
    setHours((prev) => {
      const next = { ...prev };
      if (closed) {
        delete next[day];
      } else {
        next[day] = [{ open: '09:00', close: '18:00' }];
      }
      return next;
    });
  }

  function addRange(day: DayKey) {
    setHours((prev) => {
      const ranges = prev[day] ?? [];
      if (ranges.length >= MAX_RANGES_PER_DAY) return prev;
      return { ...prev, [day]: [...ranges, { open: '09:00', close: '18:00' }] };
    });
  }

  function removeRange(day: DayKey, index: number) {
    setHours((prev) => {
      const ranges = (prev[day] ?? []).filter((_, i) => i !== index);
      const next = { ...prev };
      if (ranges.length === 0) delete next[day];
      else next[day] = ranges;
      return next;
    });
  }

  function updateRange(day: DayKey, index: number, field: 'open' | 'close', value: string) {
    setHours((prev) => {
      const ranges = [...(prev[day] ?? [])];
      ranges[index] = { ...ranges[index], [field]: value };
      return { ...prev, [day]: ranges };
    });
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    update.mutate({ id: business.id, amenities, structuredHours: hours });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <h2 className="font-heading text-lg font-semibold text-foreground">{business.name}</h2>

      <div>
        <Label className="mb-2 block">Amenities</Label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {AMENITY_VALUES.map((a) => (
            <Label key={a} className="flex cursor-pointer items-center gap-2 text-sm text-text-secondary">
              <Checkbox checked={amenities.includes(a)} onCheckedChange={() => toggleAmenity(a)} />
              {AMENITY_LABELS[a]}
            </Label>
          ))}
        </div>
      </div>

      <div>
        <Label className="mb-2 flex items-center gap-1.5">
          <Clock className="size-4" />
          Opening hours
        </Label>
        <div className="flex flex-col gap-2">
          {DAY_KEYS.map((day) => {
            const ranges = hours[day] ?? [];
            const closed = ranges.length === 0;
            return (
              <div key={day} className="flex flex-col gap-1.5 rounded-md border border-border p-2.5 sm:flex-row sm:items-start sm:gap-3">
                <div className="flex w-32 shrink-0 items-center justify-between gap-2 sm:justify-start">
                  <span className="text-sm font-medium text-foreground">{DAY_LABELS[day]}</span>
                  <Label className="flex cursor-pointer items-center gap-1.5 text-xs text-text-secondary">
                    <Checkbox checked={closed} onCheckedChange={(checked) => toggleDayClosed(day, checked === true)} />
                    Closed
                  </Label>
                </div>
                {!closed && (
                  <div className="flex flex-1 flex-col gap-1.5">
                    {ranges.map((range, i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <input
                          type="time"
                          value={range.open}
                          onChange={(e) => updateRange(day, i, 'open', e.target.value)}
                          className="h-8 rounded-md border border-input bg-background px-2 text-sm"
                        />
                        <span className="text-xs text-text-secondary">to</span>
                        <input
                          type="time"
                          value={range.close}
                          onChange={(e) => updateRange(day, i, 'close', e.target.value)}
                          className="h-8 rounded-md border border-input bg-background px-2 text-sm"
                        />
                        <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove time range" onClick={() => removeRange(day, i)}>
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    ))}
                    {ranges.length < MAX_RANGES_PER_DAY && (
                      <Button type="button" variant="outline" size="sm" className="w-fit gap-1" onClick={() => addRange(day)}>
                        <Plus className="size-3.5" />
                        Add time range
                      </Button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {update.error && <p className="text-sm text-error">{update.error.message}</p>}
      {update.isSuccess && <p className="text-sm text-success">Saved.</p>}
      <Button type="submit" disabled={update.isPending} className="self-start bg-gold text-gold-foreground hover:bg-gold/85">
        {update.isPending ? 'Saving...' : 'Save hours & amenities'}
      </Button>
    </form>
  );
}

export function BusinessHoursAmenitiesManager() {
  const { data: myBusinesses, isLoading } = trpc.businesses.getMyBusinesses.useQuery();

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-64 rounded-lg" />
      </div>
    );
  }

  const businesses = (myBusinesses as MyBusiness[] | undefined) ?? [];

  if (businesses.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-8 text-center shadow-sm">
        <Clock className="size-8 text-text-secondary" strokeWidth={1.5} />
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
        <HoursAmenitiesForm key={business.id} business={business} />
      ))}
    </div>
  );
}
