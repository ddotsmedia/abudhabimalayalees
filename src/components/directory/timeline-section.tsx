import Link from 'next/link';
import { TimelineVisual, type TimelineEntryData } from '@/components/profile/timeline-visual';

const COMPACT_ENTRY_COUNT = 3;

// Profile Enhancement Phase 2.5 task 4 — "show timeline section with
// collapsible entries, 'View Full Timeline' link." A compact slice
// (most recent 3, `getTimeline` already sorts by start_date desc) of
// the same shared TimelineVisual the full page at
// /directory/[id]/timeline renders every entry with — the "collapsible"
// requirement is satisfied per-entry (native <details>/<summary> inside
// TimelineVisual itself), not by this section separately collapsing.
export function TimelineSection({ memberId, entries }: { memberId: string; entries: TimelineEntryData[] }) {
  if (entries.length === 0) return null;

  const compact = entries.slice(0, COMPACT_ENTRY_COUNT);

  return (
    <div className="mt-6 w-full rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <h2 className="font-heading text-lg font-semibold text-foreground">Timeline</h2>
      <div className="mt-3">
        <TimelineVisual entries={compact} />
      </div>
      <Link href={`/directory/${memberId}/timeline`} className="inline-flex min-h-11 items-center mt-3 text-sm font-medium text-gold hover:underline">
        View Full Timeline &rarr;
      </Link>
    </div>
  );
}
