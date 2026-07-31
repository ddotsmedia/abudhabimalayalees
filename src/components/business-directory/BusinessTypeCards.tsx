'use client';

import { Briefcase, Factory, Globe, Handshake, Landmark, Rocket, Store } from 'lucide-react';
import { BUSINESS_TYPE_LABELS, type BusinessType } from '@/lib/business-type';
import { BUSINESS_TYPE_VALUES } from '@/server/db/schema/enums';

// Advanced Business Registration Form, round 2 — extracted from the
// inline cards `business-register-form.tsx` already had (Advanced
// Business Registration Form's own Step 1) into a standalone component,
// per this task's own "New components: BusinessTypeCards.tsx" list.
// Not new UX — the click-to-select visual-card behavior, gold
// selected-state highlight, and 2/4-column responsive grid all already
// existed inline; this is a pure extraction plus the task's own
// icon-per-card ask made explicit (swapped `llc`'s icon from the
// generic `Store` it shared with `retail` to `Landmark`, a closer match
// for "LLC / Company," since the task's own worked list pairs a
// distinct icon with each of its 6 named cards).
//
// Kept all 8 of this table's real, already-live `BUSINESS_TYPE_VALUES`
// (sole_proprietor/llc/retail/manufacturing/partnership/online/startup/
// other) rather than trimming to the task's own literal 6-card list —
// `partnership`/`startup` are real, already-shipped enum values a
// business might already have stored (this enum went live in migration
// 0085, one phase before this one); dropping their cards from the UI
// would leave an existing business's own selected type unrepresentable
// in this picker. See BLOCKERS.md.
const BUSINESS_TYPE_ICONS: Record<BusinessType, typeof Briefcase> = {
  sole_proprietor: Briefcase,
  llc: Landmark,
  retail: Store,
  manufacturing: Factory,
  partnership: Handshake,
  online: Globe,
  startup: Rocket,
  other: Store,
};

export function BusinessTypeCards({ value, onChange }: { value: BusinessType | null; onChange: (value: BusinessType | null) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
      {BUSINESS_TYPE_VALUES.map((type) => {
        const Icon = BUSINESS_TYPE_ICONS[type];
        const selected = value === type;
        return (
          <button
            key={type}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(selected ? null : type)}
            className="flex min-h-12 flex-col items-center gap-1.5 rounded-lg border p-3 text-center text-xs font-medium transition-colors duration-200 ease-out"
            style={
              selected
                ? { borderColor: 'var(--gold)', backgroundColor: 'color-mix(in srgb, var(--gold) 10%, transparent)' }
                : { borderColor: 'var(--border)' }
            }
          >
            <Icon className="size-5" strokeWidth={1.75} />
            {BUSINESS_TYPE_LABELS[type]}
          </button>
        );
      })}
    </div>
  );
}
