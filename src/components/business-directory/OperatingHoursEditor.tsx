'use client';

import { useState } from 'react';
import { Copy, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
type Day = (typeof DAYS)[number];
const DAY_LABELS: Record<Day, string> = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };

type DayRange = { open: string; close: string };
type StructuredHours = Partial<Record<Day, DayRange[]>>;
type HolidayEntry = { date: string; label?: string; closed: boolean; open?: string; close?: string };

const PRESETS: { name: string; open: string; close: string }[] = [
  { name: 'Standard (9am–6pm)', open: '09:00', close: '18:00' },
  { name: 'Retail (10am–10pm)', open: '10:00', close: '22:00' },
  { name: 'Food (11am–11pm)', open: '11:00', close: '23:00' },
];

const ALL_DAY: DayRange = { open: '00:00', close: '23:59' };
const is24Hours = (r: DayRange | undefined) => r?.open === ALL_DAY.open && r?.close === ALL_DAY.close;

// Business Registration Steps 3-4 — Step 3's "Operating Hours." Writes
// to `businesses.structuredHours`/`holidayHours` via the existing
// `updateMyBusiness` patch mutation (both columns/schemas already
// existed server-side before this phase — `structuredHours` had no
// owner-facing editor at all until now; see BLOCKERS.md). Deliberately
// separate from the pre-existing free-text `BusinessHoursEditor` right
// above it on the page rather than replacing it — that field is still
// what a few older places in this app read as a display fallback.
export function OperatingHoursEditor({
  businessId,
  structuredHours,
  holidayHours,
}: {
  businessId: string;
  structuredHours: StructuredHours | null;
  holidayHours: HolidayEntry[];
}) {
  const utils = trpc.useUtils();
  const update = trpc.businesses.updateMyBusiness.useMutation({
    onSuccess: () => utils.businesses.getMyBusinesses.invalidate(),
  });

  const [hours, setHours] = useState<StructuredHours>(structuredHours ?? {});
  const [holidays, setHolidays] = useState<HolidayEntry[]>(holidayHours ?? []);
  const [newHoliday, setNewHoliday] = useState<HolidayEntry>({ date: '', closed: true });
  const [saved, setSaved] = useState(false);

  const setDay = (day: Day, range: DayRange | null) => {
    setSaved(false);
    setHours((prev) => ({ ...prev, [day]: range ? [range] : [] }));
  };

  const applyPreset = (preset: { open: string; close: string }) => {
    setSaved(false);
    const next: StructuredHours = {};
    DAYS.forEach((d) => {
      next[d] = [{ open: preset.open, close: preset.close }];
    });
    setHours(next);
  };

  const copyToAll = (day: Day) => {
    const range = hours[day]?.[0];
    if (!range) return;
    setSaved(false);
    const next: StructuredHours = {};
    DAYS.forEach((d) => {
      next[d] = [range];
    });
    setHours(next);
  };

  const onSave = async () => {
    setSaved(false);
    await update.mutateAsync({ id: businessId, structuredHours: hours, holidayHours: holidays });
    setSaved(true);
  };

  const addHoliday = () => {
    if (!newHoliday.date) return;
    setHolidays((prev) => [...prev, newHoliday].sort((a, b) => a.date.localeCompare(b.date)));
    setNewHoliday({ date: '', closed: true });
    setSaved(false);
  };

  const removeHoliday = (date: string) => {
    setHolidays((prev) => prev.filter((h) => h.date !== date));
    setSaved(false);
  };

  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4">
      <p className="text-sm font-medium text-foreground">Detailed operating hours</p>
      <p className="text-xs text-text-secondary">Used to show &quot;Open now&quot; / &quot;Closes at…&quot; on your listing.</p>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <Button key={p.name} type="button" size="sm" variant="outline" onClick={() => applyPreset(p)}>
            {p.name}
          </Button>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        {DAYS.map((day) => {
          const range = hours[day]?.[0];
          const closed = !range;
          const all24 = is24Hours(range);
          return (
            <div key={day} className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-2">
              <span className="w-10 text-sm font-medium text-foreground">{DAY_LABELS[day]}</span>
              <label className="flex items-center gap-1.5 text-xs text-text-secondary">
                <input type="checkbox" checked={!closed} onChange={(e) => setDay(day, e.target.checked ? { open: '09:00', close: '18:00' } : null)} className="size-3.5" />
                Open
              </label>
              {!closed && (
                <>
                  <label className="flex items-center gap-1.5 text-xs text-text-secondary">
                    <input type="checkbox" checked={all24} onChange={(e) => setDay(day, e.target.checked ? ALL_DAY : { open: '09:00', close: '18:00' })} className="size-3.5" />
                    24 Hours
                  </label>
                  {!all24 && (
                    <>
                      <Input type="time" value={range?.open ?? '09:00'} onChange={(e) => setDay(day, { open: e.target.value, close: range?.close ?? '18:00' })} className="w-28" />
                      <span className="text-xs text-text-secondary">to</span>
                      <Input type="time" value={range?.close ?? '18:00'} onChange={(e) => setDay(day, { open: range?.open ?? '09:00', close: e.target.value })} className="w-28" />
                    </>
                  )}
                  <Button type="button" size="icon" variant="ghost" aria-label={`Copy ${DAY_LABELS[day]} hours to all days`} onClick={() => copyToAll(day)}>
                    <Copy className="size-3.5" />
                  </Button>
                </>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-col gap-2 border-t border-border pt-3">
        <p className="text-sm font-medium text-foreground">Holiday hours</p>
        {holidays.map((h) => (
          <div key={h.date} className="flex items-center justify-between gap-2 rounded-lg bg-muted/30 p-2 text-sm">
            <span>
              {h.date} {h.label ? `— ${h.label}` : ''} — {h.closed ? 'Closed' : `${h.open}–${h.close}`}
            </span>
            <Button type="button" size="icon" variant="ghost" aria-label="Remove holiday" onClick={() => removeHoliday(h.date)}>
              <Trash2 className="size-3.5 text-error" />
            </Button>
          </div>
        ))}
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <Label htmlFor="holiday-date" className="text-xs">
              Date
            </Label>
            <Input id="holiday-date" type="date" value={newHoliday.date} onChange={(e) => setNewHoliday((h) => ({ ...h, date: e.target.value }))} className="mt-1" />
          </div>
          <div>
            <Label htmlFor="holiday-label" className="text-xs">
              Label (optional)
            </Label>
            <Input id="holiday-label" value={newHoliday.label ?? ''} onChange={(e) => setNewHoliday((h) => ({ ...h, label: e.target.value }))} placeholder="e.g. Eid" className="mt-1 w-32" />
          </div>
          <label className="flex items-center gap-1.5 pb-1.5 text-xs text-text-secondary">
            <input type="checkbox" checked={newHoliday.closed} onChange={(e) => setNewHoliday((h) => ({ ...h, closed: e.target.checked }))} className="size-3.5" />
            Closed
          </label>
          {!newHoliday.closed && (
            <>
              <Input type="time" value={newHoliday.open ?? '09:00'} onChange={(e) => setNewHoliday((h) => ({ ...h, open: e.target.value }))} className="w-28" />
              <Input type="time" value={newHoliday.close ?? '18:00'} onChange={(e) => setNewHoliday((h) => ({ ...h, close: e.target.value }))} className="w-28" />
            </>
          )}
          <Button type="button" size="sm" variant="outline" onClick={addHoliday} disabled={!newHoliday.date}>
            <Plus className="size-3.5" /> Add
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button type="button" size="sm" onClick={onSave} disabled={update.isPending} className="self-start bg-gold text-gold-foreground hover:bg-gold/85">
          {update.isPending ? 'Saving…' : 'Save hours'}
        </Button>
        {saved && (
          <span className="flex items-center gap-1 text-xs text-success">
            <CheckCircle2 className="size-3.5" /> Saved
          </span>
        )}
      </div>
    </div>
  );
}
