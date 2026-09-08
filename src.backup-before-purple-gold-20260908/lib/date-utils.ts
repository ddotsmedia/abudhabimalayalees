import { differenceInCalendarDays, format, formatDistanceToNowStrict, isValid } from 'date-fns';

// Top 5 Priority Technologies session -- centralizes date formatting /
// relative-time / expiry-status logic this app had re-implemented ad
// hoc in several places (ExtractedDataEditor.tsx's own `daysUntil` +
// `formatMonthsOrDays`, references-section.tsx's own `ExpiresBadge`,
// DocumentsVerificationSection.tsx's own `isPastDate`, event-card.tsx's
// own `formatEventDate`, all hand-rolled `Date` math / raw
// `toLocaleDateString` calls). Built on `date-fns` -- a real, worthwhile
// new dependency (tree-shakeable, well-established, low-risk), unlike
// the Radix UI migration this session's PROMPTS.md entry explains was
// skipped as a non-addition.
//
// Deliberately NOT a mechanical replacement of every existing
// `toLocaleDateString`/`Intl.DateTimeFormat` call site in this app (48
// of them, confirmed via grep across src/lib and src/components) --
// only wired into the specific, brief-named real use cases documented
// in PROMPTS.md (license/document expiry, job "posted X ago", event
// date display, member join date). The rest are left untouched on
// purpose; a wholesale sweep is out of scope and risks regressions in
// files this session didn't otherwise need to touch.

function toDate(value: Date | string | null | undefined): Date | null {
  if (value == null) return null;
  const parsed = value instanceof Date ? value : new Date(value);
  return isValid(parsed) ? parsed : null;
}

/**
 * "3 Aug 2026" by default -- same day/month/year shape this app's own
 * components already print (event-card.tsx's `formatEventDate`,
 * timeline-labels.ts), just centralized and null-safe. Returns an em
 * dash for a missing/unparseable date rather than throwing or printing
 * "Invalid Date".
 */
export function formatDate(value: Date | string | null | undefined, pattern = 'd MMM yyyy'): string {
  const date = toDate(value);
  return date ? format(date, pattern) : '—';
}

/**
 * "3 days ago" / "2 hours ago" -- for a future date, reads "in 2 hours"
 * instead. `formatDistanceToNowStrict` (exact single unit, no "about")
 * reads more naturally for this kind of short UI copy than date-fns'
 * own looser `formatDistanceToNow`.
 */
export function formatRelativeTime(value: Date | string | null | undefined): string {
  const date = toDate(value);
  if (!date) return '—';
  const isFuture = date.getTime() > Date.now();
  const distance = formatDistanceToNowStrict(date);
  return isFuture ? `in ${distance}` : `${distance} ago`;
}

export type ExpiryStatus = 'expired' | 'expiring-soon' | 'valid' | 'unknown';

export type ExpiryInfo = {
  status: ExpiryStatus;
  /** Calendar days until expiry; negative once expired. `null` when there's no date to compare. */
  daysRemaining: number | null;
  label: string;
};

/**
 * Shared expiry classification -- generalizes the "expired / expiring
 * soon / valid" three-way split this app already computed by hand in
 * ExtractedDataEditor.tsx (`expired`/`expiringSoon`, a 182-day window)
 * and references-section.tsx's `ExpiresBadge` (a 3/10-day threshold).
 * Callers pass their own `warnWithinDays` window rather than one
 * hardcoded value -- "expiring soon" means a very different span for a
 * multi-year trade license than for a 30-day reference request.
 */
export function getExpiryStatus(value: Date | string | null | undefined, warnWithinDays = 30): ExpiryInfo {
  const date = toDate(value);
  if (!date) return { status: 'unknown', daysRemaining: null, label: 'No expiry date' };

  const daysRemaining = differenceInCalendarDays(date, new Date());
  if (daysRemaining < 0) {
    return { status: 'expired', daysRemaining, label: `Expired ${formatRelativeTime(date)}` };
  }
  if (daysRemaining <= warnWithinDays) {
    return {
      status: 'expiring-soon',
      daysRemaining,
      label: daysRemaining === 0 ? 'Expires today' : `Expires in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'}`,
    };
  }
  return { status: 'valid', daysRemaining, label: `Valid until ${formatDate(date)}` };
}
