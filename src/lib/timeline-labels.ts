import type { TIMELINE_ENTRY_TYPE_VALUES } from '@/server/db/schema/enums';

export type TimelineEntryType = (typeof TIMELINE_ENTRY_TYPE_VALUES)[number];

// Profile Enhancement Phase 2.5 — shared label/icon-name text, same
// "one place so text can't drift" precedent as career-level.ts and
// personality/labels.ts. Icon NAMES, not components, so this stays
// server-usable (timeline-icon.tsx maps these to real lucide-react
// components client-side).
export const TIMELINE_TYPE_LABELS: Record<TimelineEntryType, string> = {
  job: 'Job',
  education: 'Education',
  certification: 'Certification',
  award: 'Award',
  volunteer: 'Volunteer',
};

export const TIMELINE_TYPE_ICON_NAMES: Record<TimelineEntryType, string> = {
  job: 'Briefcase',
  education: 'GraduationCap',
  certification: 'BadgeCheck',
  award: 'Trophy',
  volunteer: 'HandHeart',
};

export function formatTimelineDateRange(startDate: string, endDate: string | null, isCurrent: boolean): string {
  const format = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  const start = format(startDate);
  if (isCurrent) return `${start} — Present`;
  if (!endDate) return start;
  return `${start} — ${format(endDate)}`;
}
