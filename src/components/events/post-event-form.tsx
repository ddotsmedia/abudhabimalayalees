'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const CATEGORY_VALUES = ['cultural', 'religious', 'social', 'educational', 'sports', 'charity', 'networking', 'other'] as const;
const TYPE_VALUES = ['offline', 'online', 'hybrid'] as const;
const TYPE_LABELS: Record<(typeof TYPE_VALUES)[number], string> = { offline: 'In person', online: 'Online', hybrid: 'Hybrid' };

// Form-level guard that mirrors the server refine on events.create. The
// server is authoritative; this just gives the member an inline message
// before the round trip.
export function validateEventDates(startDate: string, endDate: string): string | null {
  if (!startDate || !endDate) return 'Choose a start and an end date and time.';
  const start = new Date(startDate).getTime();
  const end = new Date(endDate).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return 'Enter valid start and end dates.';
  if (end < start) return 'The end date must be on or after the start date.';
  return null;
}

export function PostEventForm({ organisation }: { organisation?: string }) {
  const router = useRouter();
  const createEvent = trpc.events.create.useMutation();
  const [formError, setFormError] = useState<string | null>(null);

  const [asOrganisation, setAsOrganisation] = useState(!!organisation);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORY_VALUES)[number]>('other');
  const [eventType, setEventType] = useState<(typeof TYPE_VALUES)[number]>('offline');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [venue, setVenue] = useState('');
  const [city, setCity] = useState('');
  const [isFree, setIsFree] = useState(true);
  const [priceAmount, setPriceAmount] = useState('');

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < 2 || description.trim().length < 20) {
      setFormError('Add a title and a description of at least 20 characters.');
      return;
    }
    const dateError = validateEventDates(startDate, endDate);
    if (dateError) {
      setFormError(dateError);
      return;
    }

    try {
      const result = await createEvent.mutateAsync({
        title: title.trim(),
        description: description.trim(),
        category,
        eventType,
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        venue: venue.trim() || undefined,
        city: city.trim() || undefined,
        isFree,
        asOrganisation,
        priceAmount: !isFree && priceAmount ? Number(priceAmount) : undefined,
      });
      router.push(`/events?submitted=${encodeURIComponent(result.id)}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not submit the event. Check your inputs.');
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8" noValidate>
      {formError && (
        <p role="alert" className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
          {formError}
        </p>
      )}

      {organisation && (
        <label className="flex items-start gap-3 rounded-xl bg-[#e6eeff] p-4 font-medium">
          <input type="checkbox" checked={asOrganisation} onChange={(e) => setAsOrganisation(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[#1f4fd8]" /> Post this event in the name of {organisation}
        </label>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="event-title">Event title</Label>
        <Input id="event-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={255} required />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>Category</Label>
          <Select value={category} onValueChange={(v) => v && setCategory(v as typeof category)}>
            <SelectTrigger aria-label="Category" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {CATEGORY_VALUES.map((c) => (
                <SelectItem key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Format</Label>
          <Select value={eventType} onValueChange={(v) => v && setEventType(v as typeof eventType)}>
            <SelectTrigger aria-label="Format" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {TYPE_VALUES.map((t) => (
                <SelectItem key={t} value={t}>{TYPE_LABELS[t]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="event-description">Description</Label>
        <textarea
          id="event-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={8000}
          rows={6}
          className="rounded-md border border-input bg-background p-2 text-sm"
          required
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="event-start">Starts</Label>
          <Input id="event-start" type="datetime-local" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="event-end">Ends</Label>
          <Input id="event-end" type="datetime-local" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="event-venue">Venue</Label>
          <Input id="event-venue" value={venue} onChange={(e) => setVenue(e.target.value)} maxLength={500} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="event-city">City / area</Label>
          <Input id="event-city" value={city} onChange={(e) => setCity(e.target.value)} maxLength={120} />
        </div>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="flex items-center gap-2">
          <Checkbox id="event-free" checked={isFree} onCheckedChange={(c) => setIsFree(c === true)} />
          <Label htmlFor="event-free" className="font-normal">Free entry</Label>
        </div>
        {!isFree && (
          <div className="flex flex-1 flex-col gap-1.5">
            <Label htmlFor="event-price">Ticket price (AED)</Label>
            <Input id="event-price" type="number" min={0} value={priceAmount} onChange={(e) => setPriceAmount(e.target.value)} />
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={createEvent.isPending}>
          {createEvent.isPending ? 'Submitting…' : 'Submit event'}
        </Button>
      </div>
    </form>
  );
}
