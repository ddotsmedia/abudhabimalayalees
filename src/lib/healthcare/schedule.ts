// Appointment slots are DERIVED from a doctor's real weekly schedule (doctor_facilities.schedule) — never invented.
// Schedule shape: { mon: [{ from: '09:00', to: '13:00', slot?: 30 }], tue: [...] }  (Asia/Dubai local time, UTC+4, no DST)
export const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
export type DayKey = (typeof DAY_KEYS)[number];
export type Window = { from: string; to: string; slot?: number };
export type Schedule = Partial<Record<DayKey, Window[]>>;
export type Slot = { at: Date; dayOffset: number; label: string };

const DUBAI_OFFSET_MIN = 240;
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;

const toMin = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** Validates untrusted jsonb into a Schedule; anything malformed is dropped. */
export function parseSchedule(raw: unknown): Schedule {
  const out: Schedule = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const k of DAY_KEYS) {
    const v = (raw as Record<string, unknown>)[k];
    if (!Array.isArray(v)) continue;
    const wins: Window[] = [];
    for (const w of v) {
      if (!w || typeof w !== 'object') continue;
      const { from, to, slot } = w as Record<string, unknown>;
      if (typeof from !== 'string' || typeof to !== 'string' || !HHMM.test(from) || !HHMM.test(to) || toMin(to) <= toMin(from)) continue;
      wins.push({ from, to, slot: typeof slot === 'number' && slot >= 10 && slot <= 240 ? slot : undefined });
    }
    if (wins.length) out[k] = wins;
  }
  return out;
}

/** Dubai wall-clock parts for an instant. */
export function dubaiNow(now: Date) {
  const t = new Date(now.getTime() + DUBAI_OFFSET_MIN * 60000);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate(), dow: t.getUTCDay(), min: t.getUTCHours() * 60 + t.getUTCMinutes() };
}

/** Upcoming slot start times (default step 30 min) from the next `days` days, soonest first. */
export function upcomingSlots(raw: unknown, now = new Date(), limit = 3, leadMin = 30, days = 8): Slot[] {
  const sched = parseSchedule(raw);
  const base = dubaiNow(now);
  const out: Slot[] = [];
  for (let k = 0; k < days; k++) {
    const dow = (base.dow + k) % 7;
    const wins = sched[DAY_KEYS[dow]];
    if (!wins) continue;
    for (const w of wins) {
      const step = w.slot ?? 30;
      for (let m = toMin(w.from); m + step <= toMin(w.to); m += step) {
        if (k === 0 && m < base.min + leadMin) continue;
        const at = new Date(Date.UTC(base.y, base.m, base.d + k, 0, m - DUBAI_OFFSET_MIN));
        out.push({ at, dayOffset: k, label: `${k === 0 ? 'Today' : k === 1 ? 'Tomorrow' : DAY_NAMES[dow]} ${hhmm(m)}` });
      }
    }
  }
  out.sort((a, b) => a.at.getTime() - b.at.getTime());
  const seen = new Set<number>();
  return out.filter((s) => (seen.has(s.at.getTime()) ? false : (seen.add(s.at.getTime()), true))).slice(0, limit);
}

/** true/false from facility opening hours (same shape as a schedule); null when hours are unknown. */
export function isOpenNow(hours: unknown, emergency24h: boolean, now = new Date()): boolean | null {
  if (emergency24h) return true;
  const sched = parseSchedule(hours);
  if (Object.keys(sched).length === 0) return null;
  const { dow, min } = dubaiNow(now);
  return (sched[DAY_KEYS[dow]] ?? []).some((w) => min >= toMin(w.from) && min < toMin(w.to));
}

export const hasSchedule = (raw: unknown) => Object.keys(parseSchedule(raw)).length > 0;
