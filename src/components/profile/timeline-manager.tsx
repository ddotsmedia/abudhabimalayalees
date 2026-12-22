'use client';

import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TimelineVisual, type TimelineEntryData } from '@/components/profile/timeline-visual';
import { TIMELINE_TYPE_LABELS } from '@/lib/timeline-labels';
import { TIMELINE_ENTRY_TYPE_VALUES } from '@/server/db/schema/enums';

const MAX_ENTRIES = 50;

type FormState = {
  title: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  description: string;
  type: (typeof TIMELINE_ENTRY_TYPE_VALUES)[number];
};

const EMPTY_FORM: FormState = { title: '', company: '', location: '', startDate: '', endDate: '', isCurrent: false, description: '', type: 'job' };

// Profile Enhancement Phase 2.5 task 3 — "/profile/timeline page — form
// to add/edit entries." Same "own memberId lookup" pattern as
// personality-quiz-flow.tsx.
export function TimelineManager() {
  const { data: ownProfile, isLoading: profileLoading } = trpc.members.getOwnProfile.useQuery();
  const memberId = ownProfile?.id;

  const timeline = trpc.profile.getTimeline.useQuery({ memberId: memberId ?? '' }, { enabled: !!memberId });
  const utils = trpc.useUtils();
  const invalidate = () => memberId && utils.profile.getTimeline.invalidate({ memberId });

  const addEntry = trpc.profile.addTimelineEntry.useMutation({ onSuccess: () => { invalidate(); setForm(EMPTY_FORM); setEditingId(null); } });
  const updateEntry = trpc.profile.updateTimelineEntry.useMutation({ onSuccess: () => { invalidate(); setForm(EMPTY_FORM); setEditingId(null); } });
  const deleteEntry = trpc.profile.deleteTimelineEntry.useMutation({ onSuccess: () => invalidate() });

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const entries: TimelineEntryData[] = timeline.data ?? [];
  const atCap = entries.length >= MAX_ENTRIES && !editingId;
  const mutation = editingId ? updateEntry : addEntry;

  const startEdit = (entry: TimelineEntryData) => {
    setEditingId(entry.id);
    setForm({
      title: entry.title,
      company: entry.company ?? '',
      location: entry.location ?? '',
      startDate: entry.startDate,
      endDate: entry.endDate ?? '',
      isCurrent: entry.isCurrent,
      description: entry.description ?? '',
      type: entry.type,
    });
    setFormError(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.title.trim()) return setFormError('Title is required.');
    if (!form.startDate) return setFormError('Start date is required.');
    if (!form.isCurrent && !form.endDate) return setFormError('End date is required unless this is your current role.');

    // company/location/description have no format constraint, so the
    // trimmed value (even '') is always valid — sent as-is rather than
    // coerced to `undefined`, so clearing a field while editing an
    // existing entry actually clears it server-side (updateTimelineEntry
    // treats an omitted/`undefined` key as "leave unchanged," not
    // "clear"). `endDate` is the one field that DOES have a format
    // constraint (regex), so it's only ever omitted (never sent as '')
    // — safe because the check above already guarantees a non-empty
    // `form.endDate` whenever `!form.isCurrent`.
    const payload = {
      title: form.title.trim(),
      company: form.company.trim(),
      location: form.location.trim(),
      startDate: form.startDate,
      endDate: form.isCurrent ? undefined : form.endDate,
      isCurrent: form.isCurrent,
      description: form.description.trim(),
      type: form.type,
    };

    if (editingId) {
      updateEntry.mutate({ id: editingId, ...payload });
    } else {
      addEntry.mutate(payload);
    }
  };

  if (profileLoading) {
    return (
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <Skeleton className="h-5 w-40 rounded" />
        <Skeleton className="h-24 rounded-lg" />
      </div>
    );
  }

  if (!memberId) {
    return (
      <div className="rounded-lg border border-border bg-card p-6 text-sm text-text-secondary shadow-sm sm:p-8">
        Complete your profile first before adding your timeline.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <h2 className="font-heading text-lg font-semibold text-foreground">{editingId ? 'Edit Entry' : 'Add Entry'}</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tl-type">Type</Label>
            <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v as FormState['type'] }))}>
              <SelectTrigger id="tl-type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIMELINE_ENTRY_TYPE_VALUES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {TIMELINE_TYPE_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tl-title">Title</Label>
            <Input id="tl-title" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} maxLength={200} required />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tl-company">Company / Organization</Label>
            <Input id="tl-company" value={form.company} onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))} maxLength={200} />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tl-location">Location</Label>
            <Input id="tl-location" value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} maxLength={200} />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tl-start">Start Date</Label>
            <Input id="tl-start" type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} required />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tl-end">End Date</Label>
            <Input
              id="tl-end"
              type="date"
              value={form.endDate}
              onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
              disabled={form.isCurrent}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Checkbox
            id="tl-current"
            checked={form.isCurrent}
            onCheckedChange={(c) => setForm((f) => ({ ...f, isCurrent: c === true, endDate: c === true ? '' : f.endDate }))}
          />
          <Label htmlFor="tl-current" className="font-normal">
            This is my current role
          </Label>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="tl-description">Description</Label>
          <Textarea id="tl-description" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={3} maxLength={4000} />
        </div>

        {atCap && <p className="text-sm text-error">You&apos;ve reached the 50-entry limit.</p>}
        {formError && (
          <p role="alert" className="text-sm text-error">
            {formError}
          </p>
        )}
        {mutation.error && (
          <p role="alert" className="text-sm text-error">
            {mutation.error.message}
          </p>
        )}

        <div className="flex gap-2">
          <Button type="submit" disabled={mutation.isPending || atCap} className="bg-gold text-gold-foreground hover:bg-gold/85">
            {mutation.isPending ? 'Saving…' : editingId ? 'Save Changes' : 'Add Entry'}
          </Button>
          {editingId && (
            <Button type="button" variant="outline" onClick={cancelEdit}>
              Cancel
            </Button>
          )}
        </div>
      </form>

      <div>
        <h2 className="mb-3 font-heading text-lg font-semibold text-foreground">Your Timeline</h2>
        {timeline.isLoading ? (
          <Skeleton className="h-32 rounded-lg" />
        ) : (
          <TimelineVisual
            entries={entries}
            renderActions={(entry) => (
              <>
                <Button type="button" size="sm" variant="outline" onClick={() => startEdit(entry)}>
                  <Pencil className="size-3.5" />
                  Edit
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  disabled={deleteEntry.isPending}
                  onClick={() => deleteEntry.mutate({ id: entry.id })}
                >
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>
              </>
            )}
          />
        )}
      </div>
    </div>
  );
}
