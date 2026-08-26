'use client';

// Advanced Business Registration Form, round 2 — task's own
// `FormProgress.tsx`: "breadcrumb + progress bar (Step 2 of 7 — 28%
// complete)." The task's brief assumes a 7-step wizard; the real
// `business-register-form.tsx` has no step/wizard machinery at all and
// the immediately-prior "Advanced Business Registration Form" phase
// already explicitly declined to retrofit fake navigation for steps
// that don't exist (see that phase's own commit message: "no step/
// wizard machinery at all... enhances the existing fields in place
// rather than retrofitting fake step navigation for 2 of 7 undefined
// steps"). This component honors that same reconciliation — it's a
// real, reusable, generically-N-step progress indicator, but this
// task's own registration form only ever passes it the two sections
// that genuinely exist (Business Type & Category, Business Details &
// License), i.e. "Step 1 of 2" / "Step 2 of 2," never a fabricated
// "of 7." See BLOCKERS.md.
export function FormProgress({ steps, currentStep }: { steps: string[]; currentStep: number }) {
  const percent = Math.round((currentStep / steps.length) * 100);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1 text-xs text-text-secondary">
        {steps.map((label, index) => {
          const stepNumber = index + 1;
          const isCurrent = stepNumber === currentStep;
          const isDone = stepNumber < currentStep;
          return (
            <span key={label} className="flex items-center gap-1">
              {index > 0 && <span aria-hidden className="opacity-50">/</span>}
              <span className={isCurrent ? 'font-semibold text-foreground' : isDone ? 'text-emerald-900' : undefined}>{label}</span>
            </span>
          );
        })}
      </div>
      <div className="flex items-center gap-2">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-gradient-to-r from-emerald-900 to-indigo-500 transition-all duration-200 ease-out" style={{ width: `${percent}%` }} />
        </div>
        <span className="shrink-0 text-xs font-medium text-text-secondary">
          Step {currentStep} of {steps.length} — {percent}%
        </span>
      </div>
    </div>
  );
}
