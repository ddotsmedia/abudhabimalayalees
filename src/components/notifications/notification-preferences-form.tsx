'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { SuccessCheck } from '@/components/ui/success-check';
import { PushSubscriptionToggle } from '@/components/notifications/push-subscription-toggle';

const TOGGLE_FIELDS = [
  { key: 'endorsement' as const, label: 'Endorsements' },
  { key: 'profileView' as const, label: 'Profile Views' },
  { key: 'recommendation' as const, label: 'Recommendations' },
  { key: 'message' as const, label: 'Messages' },
  { key: 'jobMatch' as const, label: 'Job Matches' },
  { key: 'event' as const, label: 'Events' },
  { key: 'achievement' as const, label: 'Achievements' },
  { key: 'review' as const, label: 'Business Reviews' },
];

const TIMEZONES = ['Asia/Dubai', 'Asia/Kolkata', 'Asia/Riyadh', 'Europe/London', 'America/New_York', 'UTC'];

type FormState = {
  endorsement: boolean;
  profileView: boolean;
  recommendation: boolean;
  message: boolean;
  jobMatch: boolean;
  event: boolean;
  achievement: boolean;
  review: boolean;
  dailyDigest: boolean;
  weeklyDigest: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  timezone: string;
};

// Engagement Phase 5, re-prompted — Feature 4's settings form. Daily/
// weekly digest send TIMES are a fixed global cron (6am / Monday 6am —
// see notification-digest-worker.ts), not a per-member setting: the
// task's own DB schema for `notification_preferences` has no time-of-
// day column for either digest, only the two boolean opt-in flags —
// so the time shown next to each toggle is a static label, not an
// editable picker that would silently do nothing. Quiet hours, unlike
// the digest times, ARE a real per-member column and a real editable
// time range.
type PreferencesData = {
  endorsement: boolean;
  profileView: boolean;
  recommendation: boolean;
  message: boolean;
  jobMatch: boolean;
  event: boolean;
  achievement: boolean;
  review: boolean;
  dailyDigest: boolean;
  weeklyDigest: boolean;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
  timezone: string;
};

function toFormState(data: PreferencesData): FormState {
  return {
    endorsement: data.endorsement,
    profileView: data.profileView,
    recommendation: data.recommendation,
    message: data.message,
    jobMatch: data.jobMatch,
    event: data.event,
    achievement: data.achievement,
    review: data.review,
    dailyDigest: data.dailyDigest,
    weeklyDigest: data.weeklyDigest,
    quietHoursEnabled: !!(data.quietHoursStart && data.quietHoursEnd),
    quietHoursStart: data.quietHoursStart?.slice(0, 5) ?? '22:00',
    quietHoursEnd: data.quietHoursEnd?.slice(0, 5) ?? '08:00',
    timezone: data.timezone,
  };
}

// Fetches, then hands off to the form once real data exists — the form
// itself only ever mounts once real preferences are available, so its
// `useState` initializer reads real server data directly with no
// separate useEffect+setState sync needed (this codebase's eslint
// config rejects that pattern — react-hooks/set-state-in-effect, hit
// repeatedly before by LocaleProvider/dark-mode/the career-path
// checklist).
export function NotificationPreferencesForm() {
  const { data, isLoading } = trpc.notification.getPreferences.useQuery();

  if (isLoading || !data) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
    );
  }

  return <PreferencesForm initialData={data} />;
}

function PreferencesForm({ initialData }: { initialData: PreferencesData }) {
  const utils = trpc.useUtils();
  const updatePreferences = trpc.notification.updatePreferences.useMutation({ onSuccess: () => utils.notification.getPreferences.invalidate() });
  const [form, setForm] = useState<FormState>(() => toFormState(initialData));

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSave = () => {
    updatePreferences.mutate({
      endorsement: form.endorsement,
      profileView: form.profileView,
      recommendation: form.recommendation,
      message: form.message,
      jobMatch: form.jobMatch,
      event: form.event,
      achievement: form.achievement,
      review: form.review,
      dailyDigest: form.dailyDigest,
      weeklyDigest: form.weeklyDigest,
      quietHoursStart: form.quietHoursEnabled ? form.quietHoursStart : null,
      quietHoursEnd: form.quietHoursEnabled ? form.quietHoursEnd : null,
      timezone: form.timezone,
    });
  };

  return (
    <div className="flex flex-col gap-6 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex flex-col gap-3">
        {TOGGLE_FIELDS.map(({ key, label }) => (
          <div key={key} className="flex items-center justify-between gap-3">
            <Label htmlFor={`pref-${key}`} className="font-normal text-foreground">
              {label}
            </Label>
            <Checkbox id={`pref-${key}`} checked={form[key]} onCheckedChange={(c) => set(key, c === true)} />
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 border-t border-border pt-4">
        <h2 className="text-sm font-medium text-foreground">Digest Emails</h2>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="pref-daily" className="font-normal text-foreground">
            Daily digest <span className="text-xs text-text-secondary">(sent daily at 6:00 AM)</span>
          </Label>
          <Checkbox id="pref-daily" checked={form.dailyDigest} onCheckedChange={(c) => set('dailyDigest', c === true)} />
        </div>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="pref-weekly" className="font-normal text-foreground">
            Weekly digest <span className="text-xs text-text-secondary">(sent Mondays at 6:00 AM)</span>
          </Label>
          <Checkbox id="pref-weekly" checked={form.weeklyDigest} onCheckedChange={(c) => set('weeklyDigest', c === true)} />
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-border pt-4">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="pref-quiet" className="font-normal text-foreground">
            Quiet Hours
          </Label>
          <Checkbox id="pref-quiet" checked={form.quietHoursEnabled} onCheckedChange={(c) => set('quietHoursEnabled', c === true)} />
        </div>
        {form.quietHoursEnabled && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="quiet-start">From</Label>
                <Input id="quiet-start" type="time" value={form.quietHoursStart} onChange={(e) => set('quietHoursStart', e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="quiet-end">Until</Label>
                <Input id="quiet-end" type="time" value={form.quietHoursEnd} onChange={(e) => set('quietHoursEnd', e.target.value)} />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="quiet-tz">Timezone</Label>
              <Select value={form.timezone} onValueChange={(v) => v && set('timezone', v)}>
                <SelectTrigger id="quiet-tz">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONES.map((tz) => (
                    <SelectItem key={tz} value={tz}>
                      {tz}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-text-secondary">During quiet hours, notifications queue until after.</p>
          </>
        )}
      </div>

      <PushSubscriptionToggle />

      {updatePreferences.error && (
        <p key={updatePreferences.error.message} className="animate-shake text-sm text-error">
          {updatePreferences.error.message}
        </p>
      )}
      {updatePreferences.isSuccess && (
        <p role="status" className="flex items-center gap-1.5 text-sm text-success">
          <SuccessCheck /> Preferences saved.
        </p>
      )}

      <Button type="button" disabled={updatePreferences.isPending} onClick={handleSave} className="w-fit bg-gold text-gold-foreground hover:bg-gold/85">
        Save Preferences
      </Button>
    </div>
  );
}
