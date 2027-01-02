export const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
export type DayKey = (typeof DAY_KEYS)[number];
export type StructuredHours = Partial<Record<DayKey, { open: string; close: string }[]>>;

function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

// Real UAE-local wall-clock time via `Intl.DateTimeFormat`, not a raw
// DB timestamp comparison — this VPS's own Postgres session runs in a
// non-UTC timezone against timezone-naive columns, a real, separately-
// documented source of bugs elsewhere in this codebase (see BLOCKERS.md
// #229's recency-scoring writeup and #231's quiet-hours logic, which
// already established this exact "compute wall-clock time via
// Intl.DateTimeFormat, never diff two stored timestamps" pattern for
// the same reason).
export function nowInUae(): { dayKey: DayKey; minutes: number } {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Dubai', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(now);
  const weekday = (parts.find((p) => p.type === 'weekday')?.value ?? 'Sun').toLowerCase().slice(0, 3) as DayKey;
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  return { dayKey: weekday, minutes: hour * 60 + minute };
}

export type HoursStatus =
  | { kind: 'open'; closesAt: string }
  | { kind: 'closed'; opensAt: string | null }
  | { kind: 'unknown' };

// Task's own "Open now • Closes 11:00 PM" / "Closed • Opens 10:00 AM."
// Returns 'unknown' (rendered as the plain free-text businessHours
// fallback, not a fabricated status) whenever structuredHours hasn't
// been set — true for every business at ship time, see businesses.ts's
// own schema comment.
export function computeHoursStatus(structuredHours: StructuredHours | null | undefined): HoursStatus {
  if (!structuredHours || Object.keys(structuredHours).length === 0) return { kind: 'unknown' };

  const { dayKey, minutes } = nowInUae();
  const todayRanges = structuredHours[dayKey] ?? [];

  for (const range of todayRanges) {
    const openMin = timeToMinutes(range.open);
    const closeMin = timeToMinutes(range.close);
    // Same-day range only (task's own literal "HH:mm" open/close pair,
    // no overnight-wraparound modeling — a business open past midnight
    // would need a 2nd range entry on the next day, same convention
    // most simple hours-of-operation UIs use).
    if (minutes >= openMin && minutes < closeMin) {
      return { kind: 'open', closesAt: range.close };
    }
  }

  // Not open right now — find the next opening, today (later) or the
  // next day that has any hours at all, scanning at most 7 days ahead.
  const futureToday = todayRanges.find((r) => timeToMinutes(r.open) > minutes);
  if (futureToday) return { kind: 'closed', opensAt: futureToday.open };

  const todayIndex = DAY_KEYS.indexOf(dayKey);
  for (let i = 1; i <= 7; i++) {
    const nextDay = DAY_KEYS[(todayIndex + i) % 7];
    const ranges = structuredHours[nextDay] ?? [];
    if (ranges.length > 0) return { kind: 'closed', opensAt: ranges[0].open };
  }

  return { kind: 'closed', opensAt: null };
}

export function formatTime12h(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

/** Open at this moment in the UAE, from the hours the owner entered. A holiday marked closed today wins. */
export function isOpenBusiness(hours: StructuredHours | null | undefined, holidays?: { date: string; closed: boolean }[] | null): boolean {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai' }).format(new Date());
  if (holidays?.some((h) => h.date === today && h.closed)) return false;
  return computeHoursStatus(hours).kind === 'open';
}
