'use client';

import { useState, type FormEvent } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PROFESSION_CATEGORY_VALUES } from '@/server/db/schema/enums';

type ProfessionCategory = (typeof PROFESSION_CATEGORY_VALUES)[number];

export const PROFESSION_CATEGORY_LABELS: Record<ProfessionCategory, string> = {
  job_seeker: 'Job Seeker',
  freelancer: 'Freelancer',
  business: 'Business',
  educator: 'Educator',
  recruiter: 'Recruiter',
  other: 'Other',
};

// Dynamic Profession/Role Management — "simple emoji input/picker,
// no new heavy dependency" (task's own literal spec). A small curated
// grid of common profession-relevant emoji plus a free-text input
// underneath so an admin isn't limited to this list — same "curated
// shortcut + free text always wins" shape as this app's other simple
// pickers (e.g. AdminNewsManager's own category Select still allows
// any seeded enum value, not a fixed hardcoded UI list).
const ICON_SUGGESTIONS = [
  '💼', '👔', '🎓', '🏪', '📚', '🎯', '💻', '🎨', '✍️', '📊',
  '🏢', '🔧', '⚕️', '👨‍🏫', '👩‍💼', '🛠️', '📈', '🎤', '🧑‍🍳', '🚀',
];

export type ProfessionFormValue = {
  id?: string;
  name: string;
  description: string;
  icon: string;
  category: ProfessionCategory;
  isActive: boolean;
};

const EMPTY_VALUE: ProfessionFormValue = {
  name: '',
  description: '',
  icon: '',
  category: 'job_seeker',
  isActive: true,
};

export function ProfessionModal({
  open,
  onOpenChange,
  initialValue,
  onSubmit,
  isSubmitting,
  error,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialValue: ProfessionFormValue | null;
  onSubmit: (value: ProfessionFormValue) => void;
  isSubmitting: boolean;
  error?: string | null;
}) {
  const [value, setValue] = useState<ProfessionFormValue>(initialValue ?? EMPTY_VALUE);

  // Re-sync local state whenever a different row is opened for editing
  // (or the modal is opened fresh for "Add profession") — React's own
  // sanctioned "adjusting state when a value changes" render-phase
  // pattern (setState directly during render, guarded by a tracked
  // "last seen" key), not a useEffect body. Same fix class this app has
  // hit repeatedly for this exact lint rule (career-path, dark-mode,
  // notification-preferences, per PROMPTS.md's Business Directory Phase
  // 10.5 entry).
  const openKey = open ? (initialValue?.id ?? 'create') : null;
  const [lastOpenKey, setLastOpenKey] = useState<string | null>(null);
  if (openKey !== lastOpenKey) {
    setLastOpenKey(openKey);
    if (openKey !== null) setValue(initialValue ?? EMPTY_VALUE);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (value.name.trim().length < 1) return;
    onSubmit({ ...value, name: value.name.trim(), description: value.description.trim(), icon: value.icon.trim() });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] w-[92vw] max-w-lg overflow-y-auto rounded-xl bg-card p-6">
        <DialogTitle>{initialValue ? `Edit ${initialValue.name}` : 'Add profession'}</DialogTitle>
        <form className="mt-4 flex flex-col gap-4" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="profession-name">Name</Label>
            <Input
              id="profession-name"
              value={value.name}
              onChange={(e) => setValue((v) => ({ ...v, name: e.target.value }))}
              required
              maxLength={150}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="profession-description">Description</Label>
            <Textarea
              id="profession-description"
              value={value.description}
              onChange={(e) => setValue((v) => ({ ...v, description: e.target.value }))}
              rows={3}
              maxLength={2000}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Category</Label>
            <Select value={value.category} onValueChange={(v) => v && setValue((val) => ({ ...val, category: v as ProfessionCategory }))}>
              <SelectTrigger aria-label="Category" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PROFESSION_CATEGORY_VALUES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {PROFESSION_CATEGORY_LABELS[c]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="profession-icon">Icon (emoji)</Label>
            <div className="flex flex-wrap gap-1.5">
              {ICON_SUGGESTIONS.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  onClick={() => setValue((v) => ({ ...v, icon }))}
                  className="flex size-9 items-center justify-center rounded-lg border text-lg transition"
                  style={value.icon === icon ? { borderColor: 'var(--gold)', backgroundColor: 'color-mix(in srgb, var(--gold) 10%, transparent)' } : { borderColor: 'var(--border)' }}
                  aria-label={`Use ${icon} icon`}
                >
                  {icon}
                </button>
              ))}
            </div>
            <Input
              id="profession-icon"
              value={value.icon}
              onChange={(e) => setValue((v) => ({ ...v, icon: e.target.value }))}
              placeholder="Or paste any emoji..."
              maxLength={50}
              className="mt-1"
            />
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="profession-active"
              checked={value.isActive}
              onCheckedChange={(c) => setValue((v) => ({ ...v, isActive: c === true }))}
            />
            <Label htmlFor="profession-active" className="font-normal">
              Active (shown during registration)
            </Label>
          </div>

          {error && <p className="text-sm text-error">{error}</p>}

          <Button type="submit" disabled={isSubmitting} className="bg-gold text-gold-foreground hover:bg-gold/85">
            {isSubmitting ? 'Saving...' : initialValue ? 'Save changes' : 'Add profession'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
