'use client';

import { useId, useState } from 'react';
import { Sparkles, RefreshCw, ArrowRight, CheckCircle2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import type { CareerSkillGap } from '@/server/db/schema/career-suggestions';

// Task 3's importance levels have no numeric score of their own — this
// is a fixed, deliberately coarse visual mapping (not a literal
// percentage the model returns) for the "progress indicators" the brief
// asks for, same "derive a visual from a category" reasoning as
// completion-progress-widget.tsx's own red/amber/green thresholds.
const IMPORTANCE_METER: Record<CareerSkillGap['importance'], { pct: number; color: string; label: string }> = {
  high: { pct: 90, color: 'bg-error', label: 'High priority' },
  medium: { pct: 60, color: 'bg-amber-500', label: 'Medium priority' },
  low: { pct: 30, color: 'bg-text-secondary', label: 'Low priority' },
};

function SkillGapRow({ gap }: { gap: CareerSkillGap }) {
  const labelId = useId();
  const meter = IMPORTANCE_METER[gap.importance];
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-background p-3">
      <div className="flex items-center justify-between text-sm">
        <span id={labelId} className="font-medium text-foreground">
          {gap.skill}
        </span>
        <span className="text-xs text-text-secondary">{meter.label}</span>
      </div>
      <div role="progressbar" aria-labelledby={labelId} aria-valuenow={meter.pct} aria-valuemin={0} aria-valuemax={100} className="h-1.5 w-full overflow-hidden rounded-full bg-border">
        <div className={`h-full rounded-full ${meter.color}`} style={{ width: `${meter.pct}%` }} />
      </div>
      {gap.learningResources.length > 0 && <p className="text-xs text-text-secondary">{gap.learningResources.join(' · ')}</p>}
    </div>
  );
}

// Task 4's "recommended actions checklist" — actionPlan is stored as one
// plain-text field (task 1's own literal column type), with the prompt
// (src/lib/ai/career-path.ts) instructing Claude to format it as a
// newline-separated list so it can double as checklist items here.
// Checked state is local-only UI state, not persisted anywhere — there's
// no per-item identity in the schema to persist against (actionPlan is
// text, not a structured array), same "presentational only" scope as
// this page's skill-gap meters.
function ActionPlanChecklist({ actionPlan }: { actionPlan: string }) {
  const items = actionPlan
    .split('\n')
    .map((line) => line.replace(/^[\s\-*•\d.)]+/, '').trim())
    .filter(Boolean);
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  if (items.length === 0) return null;

  return (
    <ul className="flex flex-col gap-2">
      {items.map((item, i) => {
        const id = `career-action-${i}`;
        return (
          <li key={id} className="flex items-start gap-2">
            <Checkbox id={id} checked={!!checked[i]} onCheckedChange={(c) => setChecked((prev) => ({ ...prev, [i]: c === true }))} className="mt-0.5" />
            <Label htmlFor={id} className={`text-sm font-normal ${checked[i] ? 'text-text-secondary line-through' : 'text-foreground'}`}>
              {item}
            </Label>
          </li>
        );
      })}
    </ul>
  );
}

export function CareerPathSection() {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.members.getCareerSuggestions.useQuery();
  const generate = trpc.members.generateCareerSuggestions.useMutation({
    onSuccess: () => utils.members.getCareerSuggestions.invalidate(),
  });

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-32 rounded-lg" />
      </div>
    );
  }

  if (!data?.hasProfile) {
    return (
      <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <h1 className="font-heading text-xl font-semibold text-foreground">Career Path Suggestions</h1>
        <p className="text-sm text-text-secondary">Complete your profile to get AI-powered career path suggestions.</p>
      </div>
    );
  }

  if (!data.configured) {
    return (
      <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <h1 className="font-heading text-xl font-semibold text-foreground">Career Path Suggestions</h1>
        <p className="text-sm text-text-secondary">
          AI-powered career suggestions aren&apos;t available yet — this feature needs an Anthropic API key that hasn&apos;t been configured.
        </p>
      </div>
    );
  }

  const suggestions = data.suggestions;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-xl font-semibold text-foreground">Career Path Suggestions</h1>
            {suggestions?.currentRole && <p className="mt-0.5 text-sm text-text-secondary">Current role: {suggestions.currentRole}</p>}
          </div>
          <Button type="button" disabled={generate.isPending} onClick={() => generate.mutate()} className="bg-gold text-foreground hover:bg-gold/85">
            {generate.isPending ? (
              'Generating…'
            ) : suggestions ? (
              <>
                <RefreshCw className="size-3.5" /> Regenerate
              </>
            ) : (
              <>
                <Sparkles className="size-3.5" /> Generate My Career Path
              </>
            )}
          </Button>
        </div>

        {generate.isError && (
          <p role="alert" className="text-sm text-error">
            {generate.error instanceof Error ? generate.error.message : 'Could not generate career suggestions right now.'}
          </p>
        )}

        {!suggestions && !generate.isPending && (
          <p className="text-sm text-text-secondary">
            Get 3 realistic career progression paths based on your occupation, skills, and experience, plus a skill-gap analysis.
          </p>
        )}

        {suggestions?.generatedAt && <p className="text-xs text-text-secondary">Last generated {new Date(suggestions.generatedAt).toLocaleDateString('en-GB')} — you can regenerate once a week.</p>}
      </div>

      {suggestions && suggestions.suggestedRoles.length > 0 && (
        <div className="flex flex-col gap-4">
          <h2 className="font-heading text-lg font-semibold text-foreground">Suggested Paths</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {suggestions.suggestedRoles.map((role, i) => (
              <div key={`${role.title}-${i}`} className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 shadow-sm">
                <div className="flex items-center gap-1.5 text-xs font-medium text-gold">
                  <ArrowRight className="size-3.5" />
                  {role.timeline}
                </div>
                <p className="font-heading font-semibold text-foreground">{role.title}</p>
                <p className="text-sm text-text-secondary">{role.description}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {role.requiredSkills.map((skill) => (
                    <span key={skill} className="rounded-full bg-gold/10 px-2 py-0.5 text-xs font-medium text-gold-text">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {suggestions && suggestions.skillGaps.length > 0 && (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
          <h2 className="font-heading text-lg font-semibold text-foreground">Skill Gap Analysis</h2>
          <div className="flex flex-col gap-2">
            {suggestions.skillGaps.map((gap) => (
              <SkillGapRow key={gap.skill} gap={gap} />
            ))}
          </div>
        </div>
      )}

      {suggestions?.actionPlan && (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
          <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
            <CheckCircle2 className="size-5 text-gold" />
            Recommended Actions
          </h2>
          <ActionPlanChecklist actionPlan={suggestions.actionPlan} />
        </div>
      )}
    </div>
  );
}
