// Business Directory Phase 2.2 — task 2's own literal "30min slots."
// Fixed 30-minute granularity for every service regardless of that
// service's own `durationMinutes` (Business Directory Phase 2.1) — a
// real per-service slot-length scheduling engine (a 45-minute haircut
// blocking 1.5 grid slots, back-to-back) is a deeper feature than this
// task asks for; every booking here reserves exactly one 30-minute
// block. Shared between `businesses.getAvailableSlots` (read) and
// `members.bookService` (write) so both compute the exact same grid —
// the write side must never trust a slot boundary the read side didn't
// also produce.
export const SLOT_MINUTES = 30;

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
}

export function generateSlots(startTime: string, endTime: string): { startTime: string; endTime: string }[] {
  const slots: { startTime: string; endTime: string }[] = [];
  let cur = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  while (cur + SLOT_MINUTES <= end) {
    slots.push({ startTime: minutesToTime(cur), endTime: minutesToTime(cur + SLOT_MINUTES) });
    cur += SLOT_MINUTES;
  }
  return slots;
}

// Parsed at UTC noon specifically to stay clear of any local-timezone
// date-boundary shift — this only ever needs "which calendar day of the
// week does this YYYY-MM-DD string represent," never a real time-of-day.
export function dayOfWeekFromDateString(dateStr: string): number {
  return new Date(`${dateStr}T12:00:00Z`).getUTCDay();
}
