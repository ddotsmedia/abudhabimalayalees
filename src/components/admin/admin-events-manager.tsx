'use client';

import { useRef, useState, type FormEvent } from 'react';
import { Search, Pencil, Trash2, CalendarDays, Upload } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EVENT_CATEGORY_LABELS, formatEventDate } from '@/components/events/event-card';

const CATEGORY_VALUES = ['cultural', 'religious', 'social', 'educational', 'sports', 'charity', 'other'] as const;
const EVENT_TYPE_VALUES = ['online', 'offline', 'hybrid'] as const;
const STATUS_VALUES = ['draft', 'published', 'cancelled', 'completed'] as const;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'] as const;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

type EventRow = {
  id: string;
  title: string;
  description: string;
  category: (typeof CATEGORY_VALUES)[number];
  eventType: (typeof EVENT_TYPE_VALUES)[number];
  startDate: Date;
  endDate: Date;
  venue: string | null;
  city: string | null;
  capacity: number | null;
  status: (typeof STATUS_VALUES)[number];
  isFree: boolean;
};

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function toLocalInputValue(date: Date) {
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

export function AdminEventsManager() {
  const utils = trpc.useUtils();
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<EventRow | null>(null);

  const { data, isLoading } = trpc.events.adminList.useQuery({ page, search: searchInput || undefined });

  const createEvent = trpc.events.adminCreate.useMutation({
    onSuccess: () => utils.events.adminList.invalidate(),
  });
  const updateEvent = trpc.events.adminUpdate.useMutation({
    onSuccess: () => {
      utils.events.adminList.invalidate();
      setEditing(null);
    },
  });
  const deleteEvent = trpc.events.adminDelete.useMutation({
    onSuccess: () => utils.events.adminList.invalidate(),
  });

  // Create form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORY_VALUES)[number]>('other');
  const [eventType, setEventType] = useState<(typeof EVENT_TYPE_VALUES)[number]>('offline');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [venue, setVenue] = useState('');
  const [city, setCity] = useState('Abu Dhabi');
  const [capacity, setCapacity] = useState('');
  const [status, setStatus] = useState<(typeof STATUS_VALUES)[number]>('draft');
  const [isFree, setIsFree] = useState(true);
  const [priceAmount, setPriceAmount] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onCreate = async (e: FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (title.trim().length < 2 || description.trim().length < 20 || !startDate || !endDate) {
      setCreateError('Fill in a title, a description of at least 20 characters, and both dates.');
      return;
    }

    const file = fileInputRef.current?.files?.[0];
    if (file && !(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
      setCreateError('Cover image must be JPEG, PNG, GIF, or WebP.');
      return;
    }
    if (file && file.size > MAX_UPLOAD_BYTES) {
      setCreateError('Cover image must be 5MB or smaller.');
      return;
    }

    try {
      await createEvent.mutateAsync({
        title: title.trim(),
        description: description.trim(),
        category,
        eventType,
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        venue: venue.trim() || undefined,
        city: city.trim() || undefined,
        capacity: capacity ? Number(capacity) : undefined,
        status,
        isFree,
        priceAmount: !isFree && priceAmount ? Number(priceAmount) : undefined,
        coverImage: file
          ? {
              filename: file.name,
              contentType: file.type as (typeof ACCEPTED_TYPES)[number],
              dataBase64: await fileToBase64(file),
            }
          : undefined,
      });
      setTitle('');
      setDescription('');
      setVenue('');
      setCapacity('');
      setPriceAmount('');
      setStartDate('');
      setEndDate('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Could not create the event.');
    }
  };

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Events</h1>
      <p className="mt-1 text-sm text-text-secondary">
        {data ? `${data.total} total` : 'Loading...'} — draft/cancelled events aren&apos;t shown on the public page.
      </p>

      <form onSubmit={onCreate} className="mt-6 flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm">
        <p className="font-heading text-sm font-semibold text-gold-foreground">Create a new event</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="c-title">Title</Label>
            <Input id="c-title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Category</Label>
            <Select value={category} onValueChange={(v) => v && setCategory(v as typeof category)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORY_VALUES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {EVENT_CATEGORY_LABELS[c]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="c-description">Description</Label>
          <Textarea id="c-description" value={description} onChange={(e) => setDescription(e.target.value)} rows={4} required />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="c-start">Starts</Label>
            <Input id="c-start" type="datetime-local" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="c-end">Ends</Label>
            <Input id="c-end" type="datetime-local" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label>Type</Label>
            <Select value={eventType} onValueChange={(v) => v && setEventType(v as typeof eventType)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EVENT_TYPE_VALUES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="c-venue">Venue</Label>
            <Input id="c-venue" value={venue} onChange={(e) => setVenue(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="c-city">City</Label>
            <Input id="c-city" value={city} onChange={(e) => setCity(e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="c-capacity">Capacity</Label>
            <Input id="c-capacity" type="number" min={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Status</Label>
            <Select value={status} onValueChange={(v) => v && setStatus(v as typeof status)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_VALUES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end gap-2 pb-1.5">
            <Checkbox id="c-free" checked={isFree} onCheckedChange={(c) => setIsFree(c === true)} />
            <Label htmlFor="c-free" className="font-normal">
              Free event
            </Label>
          </div>
        </div>

        {!isFree && (
          <div className="flex flex-col gap-1.5 sm:w-1/3">
            <Label htmlFor="c-price">Price (AED)</Label>
            <Input id="c-price" type="number" min={0} value={priceAmount} onChange={(e) => setPriceAmount(e.target.value)} />
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="c-cover">Cover image (optional, max 5MB)</Label>
          <input
            id="c-cover"
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_TYPES.join(',')}
            className="text-sm text-gold-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-gold/10 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-gold"
          />
        </div>

        {createError && <p className="text-sm text-error">{createError}</p>}

        <Button
          type="submit"
          disabled={createEvent.isPending}
          className="w-full bg-gold text-gold-foreground hover:bg-gold/85 sm:w-auto sm:self-start"
        >
          <Upload className="size-4" />
          {createEvent.isPending ? 'Creating...' : 'Create event'}
        </Button>
      </form>

      <div className="relative mt-8 max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-secondary" />
        <Input
          type="search"
          placeholder="Search title..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="h-10 rounded-lg bg-card pl-9 text-sm"
        />
      </div>

      {isLoading ? (
        <div className="mt-6 flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-3 text-center">
          <CalendarDays className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No events match.</p>
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-2">
          {data.items.map((ev) => (
            <div
              key={ev.id}
              className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-gold-foreground">{ev.title}</p>
                <p className="truncate text-sm text-text-secondary">
                  {formatEventDate(ev.startDate)} · {EVENT_CATEGORY_LABELS[ev.category] ?? ev.category} ·{' '}
                  <span className={ev.status === 'published' ? 'text-gold' : ''}>{ev.status}</span>
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button variant="outline" size="sm" onClick={() => setEditing(ev)}>
                  <Pencil className="size-3.5" />
                  Edit
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    if (confirm(`Delete event "${ev.title}"? This cannot be undone.`)) {
                      deleteEvent.mutate({ id: ev.id });
                    }
                  }}
                >
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            Previous
          </Button>
          <span className="text-sm text-text-secondary">
            Page {data.page} of {data.totalPages}
          </span>
          <Button variant="outline" disabled={page >= data.totalPages} onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}>
            Next
          </Button>
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        {editing && (
          <DialogContent className="max-h-[85vh] w-[92vw] max-w-lg overflow-y-auto rounded-xl bg-card p-6">
            <DialogTitle>Edit {editing.title}</DialogTitle>
            <form
              className="mt-4 flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                updateEvent.mutate({
                  id: editing.id,
                  title: editing.title,
                  description: editing.description,
                  category: editing.category,
                  eventType: editing.eventType,
                  startDate: new Date(editing.startDate).toISOString(),
                  endDate: new Date(editing.endDate).toISOString(),
                  venue: editing.venue,
                  city: editing.city,
                  capacity: editing.capacity,
                  status: editing.status,
                  isFree: editing.isFree,
                });
              }}
            >
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="e-title">Title</Label>
                <Input id="e-title" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} required />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="e-description">Description</Label>
                <Textarea
                  id="e-description"
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  rows={4}
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="e-start">Starts</Label>
                  <Input
                    id="e-start"
                    type="datetime-local"
                    value={toLocalInputValue(editing.startDate)}
                    onChange={(e) => setEditing({ ...editing, startDate: new Date(e.target.value) })}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="e-end">Ends</Label>
                  <Input
                    id="e-end"
                    type="datetime-local"
                    value={toLocalInputValue(editing.endDate)}
                    onChange={(e) => setEditing({ ...editing, endDate: new Date(e.target.value) })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label>Category</Label>
                  <Select value={editing.category} onValueChange={(v) => v && setEditing({ ...editing, category: v as EventRow['category'] })}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORY_VALUES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {EVENT_CATEGORY_LABELS[c]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Status</Label>
                  <Select value={editing.status} onValueChange={(v) => v && setEditing({ ...editing, status: v as EventRow['status'] })}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_VALUES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="e-venue">Venue</Label>
                  <Input id="e-venue" value={editing.venue ?? ''} onChange={(e) => setEditing({ ...editing, venue: e.target.value || null })} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="e-city">City</Label>
                  <Input id="e-city" value={editing.city ?? ''} onChange={(e) => setEditing({ ...editing, city: e.target.value || null })} />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox id="e-free" checked={editing.isFree} onCheckedChange={(c) => setEditing({ ...editing, isFree: c === true })} />
                <Label htmlFor="e-free" className="font-normal">
                  Free event
                </Label>
              </div>

              {updateEvent.error && <p className="text-sm text-error">{updateEvent.error.message}</p>}

              <Button type="submit" disabled={updateEvent.isPending} className="bg-gold text-gold-foreground hover:bg-gold/85">
                {updateEvent.isPending ? 'Saving...' : 'Save changes'}
              </Button>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
