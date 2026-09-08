import { useId } from 'react';
import { CheckCircle2, Circle } from 'lucide-react';

export type CompletionItem = { key: string; label: string; complete: boolean; points: number };

// Registration Phase 7.1 task 3 — shared presentational widget for both
// /complete-profile (fed from the page's own live, unsaved-form-state
// preview — see BLOCKERS.md for why that stays local rather than
// switching to profile.getCompletionProgress) and /dashboard (fed
// directly from that procedure). Pure display component, no data
// fetching of its own, so one visual design serves both call sites.
export function CompletionProgressWidget({
  title,
  score,
  maxScore,
  breakdown,
  bonusActions = [],
}: {
  title: string;
  score: number;
  maxScore: number;
  breakdown: CompletionItem[];
  bonusActions?: CompletionItem[];
}) {
  const labelId = useId();
  const pct = maxScore > 0 ? Math.min(100, Math.round((score / maxScore) * 100)) : 0;
  // Task 3's own thresholds: red <50%, yellow 50-75%, green 75%+.
  const barColor = pct >= 75 ? 'bg-success' : pct >= 50 ? 'bg-amber-500' : 'bg-error';
  const textColor = pct >= 75 ? 'text-success' : pct >= 50 ? 'text-amber-600' : 'text-error';
  const allItems = [...breakdown, ...bonusActions];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-sm">
        <span id={labelId} className="font-medium text-foreground">
          {title}
        </span>
        <span aria-live="polite" className={`font-medium ${textColor}`}>
          {pct}% complete
        </span>
      </div>
      <div
        role="progressbar"
        aria-labelledby={labelId}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2.5 w-full overflow-hidden rounded-full bg-border"
      >
        <div className={`h-full rounded-full transition-[width] duration-500 ease-out ${barColor}`} style={{ width: `${pct}%` }} />
      </div>

      {pct >= 100 && (
        <p className="flex items-center gap-1.5 text-sm font-medium text-success duration-300 animate-in fade-in-0 zoom-in-95">
          <CheckCircle2 className="size-4" />
          All set — this profile is complete!
        </p>
      )}

      {allItems.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-medium text-text-secondary">Recommended next steps</p>
          <ul className="flex flex-col gap-1">
            {allItems.map((item) => (
              <li key={item.key} className="flex items-center gap-2 text-sm">
                {item.complete ? (
                  <CheckCircle2 className="size-4 shrink-0 text-success" />
                ) : (
                  <Circle className="size-4 shrink-0 text-text-secondary" />
                )}
                <span className={item.complete ? 'text-text-secondary line-through' : 'text-foreground'}>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
