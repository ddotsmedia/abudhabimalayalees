import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PersonalityIcon } from '@/components/profile/personality-icon';
import { WORK_STYLE_LABELS, WORK_STYLE_DESCRIPTIONS, buildPersonalityTypeTitle } from '@/lib/personality/labels';
import type { WorkStyle, CommunicationStyle } from '@/lib/personality/questions';

export type PersonalityResultData = {
  workStyle: WorkStyle;
  communicationStyle: CommunicationStyle;
  values: string[];
  strengths: string[];
};

// Profile Enhancement Phase 2.4 task 5 — shared between the just-
// submitted results screen (personality-quiz-flow.tsx) and the
// already-completed state shown on revisiting /profile/quiz, so the two
// can never visually drift.
export function PersonalityResults({ result, onRetake }: { result: PersonalityResultData; onRetake?: () => void }) {
  const title = buildPersonalityTypeTitle(result.workStyle, result.communicationStyle);

  return (
    <div className="flex flex-col items-center gap-6 rounded-lg border border-border bg-card p-6 text-center shadow-sm sm:p-8">
      <div className="flex size-16 items-center justify-center rounded-full bg-gold/10 text-gold">
        <PersonalityIcon workStyle={result.workStyle} className="size-8" />
      </div>

      <div>
        <h2 className="font-heading text-2xl font-semibold text-foreground">{title}</h2>
        <p className="mt-2 max-w-md text-sm text-text-secondary">{WORK_STYLE_DESCRIPTIONS[result.workStyle]}</p>
      </div>

      <div className="grid w-full max-w-md gap-4 text-left sm:grid-cols-2">
        <div>
          <h3 className="text-xs font-semibold tracking-wide text-text-secondary uppercase">Top strengths</h3>
          <ul className="mt-2 flex flex-col gap-1.5">
            {result.strengths.map((s) => (
              <li key={s} className="flex items-center gap-2 text-sm text-foreground">
                <span className="size-1.5 shrink-0 rounded-full bg-gold" />
                {s}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-xs font-semibold tracking-wide text-text-secondary uppercase">Core values</h3>
          <ul className="mt-2 flex flex-col gap-1.5">
            {result.values.map((v) => (
              <li key={v} className="flex items-center gap-2 text-sm text-foreground">
                <span className="size-1.5 shrink-0 rounded-full bg-gold" />
                {v}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
        <Button type="button" className="bg-gold text-gold-foreground hover:bg-gold/85" render={<Link href="/profile" />}>
          Add to Profile
        </Button>
        {onRetake && (
          <Button type="button" variant="outline" onClick={onRetake}>
            <RotateCcw className="size-4" />
            Retake Quiz
          </Button>
        )}
      </div>
    </div>
  );
}

export function personalityTypeLabel(workStyle: WorkStyle): string {
  return WORK_STYLE_LABELS[workStyle];
}
