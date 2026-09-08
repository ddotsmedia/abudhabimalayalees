import type { ReactNode } from 'react';
import { TimelineIcon } from '@/components/profile/timeline-icon';
import { TIMELINE_TYPE_LABELS, formatTimelineDateRange, type TimelineEntryType } from '@/lib/timeline-labels';

export type TimelineEntryData = {
  id: string;
  title: string;
  company: string | null;
  location: string | null;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  description: string | null;
  type: TimelineEntryType;
};

// Profile Enhancement Phase 2.5 task 3 — "vertical line with dots,
// cards alternating left/right on desktop, stacked on mobile." Pure
// presentational (no hooks, no 'use client' needed of its own — safe to
// render from a Server Component), shared by the self-service preview
// on /profile/timeline, the compact section on /directory/[id], and the
// full page at /directory/[id]/timeline, so the visual can't drift
// between the three. `renderActions` is the only seam for
// edit/delete controls — omitted entirely on the two public/read-only
// call sites. Each entry is a native <details>/<summary> (task 4's own
// "collapsible entries" — same zero-JS idiom SEO Phase 5.1 already
// established in business-about-section.tsx, not a new disclosure
// primitive).
export function TimelineVisual({ entries, renderActions }: { entries: TimelineEntryData[]; renderActions?: (entry: TimelineEntryData) => ReactNode }) {
  if (entries.length === 0) {
    return <p className="text-sm text-text-secondary">No timeline entries yet.</p>;
  }

  return (
    <div className="relative flex flex-col gap-6 py-2">
      <div aria-hidden className="absolute top-0 bottom-0 left-4 w-px bg-border sm:left-1/2 sm:-translate-x-1/2" />
      {entries.map((entry, index) => {
        const isLeft = index % 2 === 0;
        return (
          <div key={entry.id} className={`relative pl-10 sm:w-1/2 sm:pl-0 ${isLeft ? 'sm:self-start sm:pr-10' : 'sm:self-end sm:pl-10'}`}>
            <span
              aria-hidden
              className={`absolute top-6 left-4 size-3 -translate-x-1/2 rounded-full border-2 border-gold bg-background sm:left-auto sm:translate-x-0 ${
                isLeft ? 'sm:right-0 sm:translate-x-1/2' : 'sm:left-0 sm:-translate-x-1/2'
              }`}
            />
            <details className="rounded-lg border border-border bg-card p-4 shadow-sm">
              <summary className="flex cursor-pointer items-start gap-2 select-none">
                <TimelineIcon type={entry.type} className="mt-0.5 size-4 shrink-0 text-gold" />
                <span className="flex-1">
                  <span className="block font-heading text-sm font-semibold text-foreground">{entry.title}</span>
                  <span className="block text-xs text-text-secondary">
                    {[TIMELINE_TYPE_LABELS[entry.type], entry.company, entry.location].filter(Boolean).join(' · ')}
                  </span>
                  <span className="block text-xs text-text-secondary">{formatTimelineDateRange(entry.startDate, entry.endDate, entry.isCurrent)}</span>
                </span>
              </summary>
              {entry.description && <p className="mt-2 text-sm whitespace-pre-line text-foreground/90">{entry.description}</p>}
              {renderActions && <div className="mt-3 flex gap-2">{renderActions(entry)}</div>}
            </details>
          </div>
        );
      })}
    </div>
  );
}
