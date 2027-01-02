'use client';

import { useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import type { SettingDefinition } from '@/lib/settings-manifest';

const CATEGORY_LABELS: Record<SettingDefinition['category'], string> = {
  site_config: 'Site Config',
  feature_flag: 'Feature Flags',
  rate_limit: 'Rate Limits',
  email_template: 'Email Templates',
};

const CATEGORY_ORDER: SettingDefinition['category'][] = ['site_config', 'feature_flag', 'rate_limit', 'email_template'];

type SettingRow = SettingDefinition & { value: string; isOverridden: boolean; updatedAt: Date | string | null };

function RateLimitEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  let parsed = { limit: 0, windowSeconds: 0 };
  try {
    parsed = JSON.parse(value);
  } catch {
    // fall through with zeros — an admin overwriting a malformed value
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        type="number"
        min={1}
        value={parsed.limit}
        onChange={(e) => onChange(JSON.stringify({ ...parsed, limit: Number(e.target.value) }))}
        className="h-9 w-24"
      />
      <span className="text-xs text-text-secondary">per</span>
      <Input
        type="number"
        min={1}
        value={parsed.windowSeconds}
        onChange={(e) => onChange(JSON.stringify({ ...parsed, windowSeconds: Number(e.target.value) }))}
        className="h-9 w-28"
      />
      <span className="text-xs text-text-secondary">seconds</span>
    </div>
  );
}

function SettingField({ setting }: { setting: SettingRow }) {
  const utils = trpc.useUtils();
  const [value, setValue] = useState(setting.value);
  const [dirty, setDirty] = useState(false);

  const update = trpc.adminSettings.updateSetting.useMutation({
    onSuccess: () => {
      setDirty(false);
      utils.adminSettings.getAll.invalidate();
    },
  });
  const reset = trpc.adminSettings.resetSetting.useMutation({
    onSuccess: () => {
      setValue(setting.default);
      setDirty(false);
      utils.adminSettings.getAll.invalidate();
    },
  });

  const onSave = () => update.mutate({ key: setting.key, value });

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-foreground">{setting.label}</p>
          <p className="text-xs text-text-secondary">{setting.description}</p>
        </div>
        {setting.isOverridden && (
          <Button variant="ghost" size="sm" onClick={() => reset.mutate({ key: setting.key })} disabled={reset.isPending}>
            <RotateCcw className="size-3.5" />
            Reset to default
          </Button>
        )}
      </div>

      {setting.type === 'select' ? (
        <select
          aria-label={setting.label}
          className="h-9 w-fit rounded-md border border-input bg-background px-3 text-sm"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            update.mutate({ key: setting.key, value: e.target.value });
          }}
        >
          {setting.options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : setting.type === 'boolean' ? (
        <div className="flex flex-wrap items-center gap-2">
          <Checkbox
            id={setting.key}
            checked={value === 'true'}
            onCheckedChange={(c) => {
              const next = c === true ? 'true' : 'false';
              setValue(next);
              update.mutate({ key: setting.key, value: next });
            }}
          />
          <Label htmlFor={setting.key} className="font-normal">
            Enabled
          </Label>
        </div>
      ) : setting.type === 'rate_limit' ? (
        <div className="flex flex-wrap items-center gap-3">
          <RateLimitEditor
            value={value}
            onChange={(v) => {
              setValue(v);
              setDirty(true);
            }}
          />
          <Button size="sm" onClick={onSave} disabled={!dirty || update.isPending}>
            <Save className="size-3.5" />
            Save
          </Button>
        </div>
      ) : setting.type === 'textarea' ? (
        <div className="flex flex-col gap-2">
          <Textarea
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setDirty(true);
            }}
            rows={4}
            className="font-mono text-xs"
          />
          <Button size="sm" onClick={onSave} disabled={!dirty || update.isPending} className="self-end">
            <Save className="size-3.5" />
            Save
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setDirty(true);
            }}
            className="h-9"
          />
          <Button size="sm" onClick={onSave} disabled={!dirty || update.isPending}>
            <Save className="size-3.5" />
            Save
          </Button>
        </div>
      )}
      {update.error && <p className="text-xs text-error">{update.error.message}</p>}
    </div>
  );
}

// Admin Panel Upgrade — every editable setting is fixed
// (SETTINGS_MANIFEST), not an arbitrary key/value editor, since a
// setting only does anything if some other file's code actually reads
// it (see src/lib/settings.ts callers). Grouped into the brief's own
// four sections.
export function AdminSettings() {
  const { data, isLoading } = trpc.adminSettings.getAll.useQuery();

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Settings</h1>
      <p className="mt-1 text-sm text-text-secondary">Site configuration, feature flags, rate limits, and email templates.</p>

      {isLoading || !data ? (
        <div className="mt-6 flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-lg" />
          ))}
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-8">
          {CATEGORY_ORDER.map((category) => {
            const settings = data.filter((s) => s.category === category);
            if (settings.length === 0) return null;
            return (
              <div key={category}>
                <h2 className="mb-3 font-heading text-lg font-medium text-foreground">{CATEGORY_LABELS[category]}</h2>
                <div className="flex flex-col gap-3">
                  {settings.map((s) => (
                    <SettingField key={s.key} setting={s} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
