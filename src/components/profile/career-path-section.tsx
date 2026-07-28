'use client';

import { useEffect, useId, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import { Sparkles, RefreshCw, ArrowRight, ChevronDown, TrendingUp, ExternalLink } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { CareerSkillGap, SuggestedCareerRole } from '@/server/db/schema/career-suggestions';

const REGENERATE_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

// Re-prompted UI spec's own literal "red=critical, orange=high,
// yellow=medium" — 'low' is a pre-existing value (see
// career-suggestions.ts schema comment) not named in this brief, mapped
// to the same visual treatment as 'medium' rather than inventing an
// unbriefed 4th color.
const IMPORTANCE_STYLE: Record<CareerSkillGap['importance'], { dot: string; badge: string; label: string }> = {
  critical: { dot: 'bg-error', badge: 'bg-error/10 text-error', label: 'Critical' },
  high: { dot: 'bg-orange-500', badge: 'bg-orange-500/10 text-orange-600', label: 'High' },
  medium: { dot: 'bg-amber-500', badge: 'bg-amber-500/10 text-amber-600', label: 'Medium' },
  low: { dot: 'bg-amber-500', badge: 'bg-amber-500/10 text-amber-600', label: 'Medium' },
};

const GROWTH_LABEL: Record<NonNullable<SuggestedCareerRole['growthPotential']>, string> = {
  high: 'High growth',
  medium: 'Steady growth',
  low: 'Stable',
};

function formatCountdown(msRemaining: number): string {
  const totalHours = Math.ceil(msRemaining / (60 * 60 * 1000));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days > 0) return `${days} day${days === 1 ? '' : 's'} ${hours} hour${hours === 1 ? '' : 's'}`;
  return `${hours} hour${hours === 1 ? '' : 's'}`;
}

// Local-only progress tracking for the action-plan checklist — there's
// no per-item identity in the schema to persist server-side against
// (actionPlan is one plain-text/markdown field, not a structured array),
// so this reads/writes browser localStorage instead, keyed by
// generatedAt so a regenerated plan starts with a fresh, unchecked list
// rather than reusing stale indices against new content.
//
// Built on useSyncExternalStore rather than a useEffect+setState read —
// this codebase's eslint config already rejects that pattern
// (react-hooks/set-state-in-effect) for the exact same "sync from an
// external system on mount" shape LocaleProvider (Registration Phase
// 8.1) and the dark-mode toggle (Registration Phase 8.3) hit before.
const checklistCache = new Map<string, Record<number, boolean>>();
const checklistListeners = new Map<string, Set<() => void>>();
const EMPTY_CHECKLIST: Record<number, boolean> = {};

function readChecklist(key: string): Record<number, boolean> {
  if (checklistCache.has(key)) return checklistCache.get(key)!;
  let value = EMPTY_CHECKLIST;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) value = JSON.parse(raw);
  } catch {
    value = EMPTY_CHECKLIST;
  }
  checklistCache.set(key, value);
  return value;
}

function writeChecklist(key: string, value: Record<number, boolean>) {
  checklistCache.set(key, value);
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage unavailable (private mode, quota) — checklist still works
    // for the current page view, just doesn't persist.
  }
  for (const listener of checklistListeners.get(key) ?? []) listener();
}

function subscribeChecklist(key: string, onStoreChange: () => void) {
  if (!checklistListeners.has(key)) checklistListeners.set(key, new Set());
  const listeners = checklistListeners.get(key)!;
  listeners.add(onStoreChange);
  return () => listeners.delete(onStoreChange);
}

function useLocalChecklist(storageKey: string) {
  const checked = useSyncExternalStore(
    (onStoreChange) => subscribeChecklist(storageKey, onStoreChange),
    () => readChecklist(storageKey),
    () => EMPTY_CHECKLIST
  );

  const toggle = (index: number, value: boolean) => {
    writeChecklist(storageKey, { ...readChecklist(storageKey), [index]: value });
  };

  return { checked, toggle };
}

function ActionPlanChecklist({ actionPlan, storageKey }: { actionPlan: string; storageKey: string }) {
  const items = actionPlan
    .split('\n')
    .map((line) => line.replace(/^[\s\-*•\d.)]+/, '').trim())
    .filter(Boolean);
  const { checked, toggle } = useLocalChecklist(storageKey);

  if (items.length === 0) return null;

  return (
    <ul className="flex flex-col gap-2">
      {items.map((item, i) => {
        const id = `career-action-${i}`;
        return (
          <li key={id} className="flex items-start gap-2">
            <Checkbox id={id} checked={!!checked[i]} onCheckedChange={(c) => toggle(i, c === true)} className="mt-0.5" />
            <Label
              htmlFor={id}
              className={cn('text-sm font-normal [&_p]:inline [&_a]:text-gold [&_a]:underline', checked[i] ? 'text-text-secondary line-through' : 'text-foreground')}
            >
              <ReactMarkdown components={{ p: 'span' }}>{item}</ReactMarkdown>
            </Label>
          </li>
        );
      })}
    </ul>
  );
}

function RoleCard({ role }: { role: SuggestedCareerRole }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className="flex flex-col rounded-lg border border-border bg-card shadow-sm">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls={panelId} className="flex w-full flex-col gap-2 p-4 text-left">
        <div className="flex items-start justify-between gap-2">
          <p className="font-heading font-semibold text-foreground">{role.title}</p>
          <ChevronDown className={cn('size-4 shrink-0 text-text-secondary transition-transform', open && 'rotate-180')} />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {role.growthPotential && (
            <span className="flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
              <TrendingUp className="size-3" />
              {GROWTH_LABEL[role.growthPotential]}
            </span>
          )}
          <span className="flex items-center gap-1 rounded-full bg-gold/10 px-2 py-0.5 text-xs font-medium text-gold-text">
            <ArrowRight className="size-3" />
            {role.timeline}
          </span>
        </div>
      </button>

      {open && (
        <div id={panelId} className="flex flex-col gap-3 border-t border-border p-4">
          <p className="text-sm text-text-secondary">{role.description}</p>

          {role.requiredSkills.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {role.requiredSkills.map((skill) => (
                <span key={skill} className="rounded-full bg-background px-2 py-0.5 text-xs text-text-secondary">
                  {skill}
                </span>
              ))}
            </div>
          )}

          {role.salaryRange && (
            <p className="text-sm font-medium text-foreground">
              Salary range: <span className="font-normal text-text-secondary">{role.salaryRange}</span>
            </p>
          )}

          <Link href={`/jobs?search=${encodeURIComponent(role.title)}`} className="flex w-fit items-center gap-1 text-sm font-medium text-gold hover:underline">
            View similar jobs
            <ExternalLink className="size-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}

// Task's own "current role → 3 paths → salary ranges" branching visual.
// Desktop-only plain CSS border lines (no charting/diagram library
// exists anywhere in this app); the task's own "mobile: simplified to
// text list" is the sibling <ul> below, not a responsive redraw of the
// same diagram.
function BranchingDiagram({ currentRoleLabel, roles }: { currentRoleLabel: string; roles: SuggestedCareerRole[] }) {
  return (
    <>
      <div className="hidden sm:flex sm:items-stretch sm:gap-0">
        <div className="flex items-center">
          <div className="rounded-lg border border-gold bg-gold/10 px-4 py-3 text-center">
            <p className="text-xs text-text-secondary">Current Role</p>
            <p className="font-heading text-sm font-semibold text-foreground">{currentRoleLabel}</p>
          </div>
        </div>
        <div className="ml-4 flex flex-col justify-center border-l-2 border-dashed border-gold/40 pl-4">
          {roles.map((role, i) => (
            <div key={`${role.title}-${i}`} className="relative flex items-center gap-3 py-3">
              <span className="absolute top-1/2 -left-4 h-px w-4 bg-gold/40" />
              <div className="rounded-lg border border-border bg-card px-3 py-2 shadow-sm">
                <p className="text-sm font-semibold text-foreground">{role.title}</p>
                <p className="text-xs text-text-secondary">{role.salaryRange ?? 'Salary range not available'}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ul className="flex flex-col gap-1.5 text-sm text-text-secondary sm:hidden">
        {roles.map((role, i) => (
          <li key={`${role.title}-${i}-mobile`}>
            {currentRoleLabel} → <span className="text-foreground">{role.title}</span> ({role.salaryRange ?? 'salary N/A'})
          </li>
        ))}
      </ul>
    </>
  );
}

function SkillGapCard({ gap }: { gap: CareerSkillGap }) {
  const style = IMPORTANCE_STYLE[gap.importance];
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-background p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-medium text-foreground">{gap.skill}</span>
        <span className={cn('flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium', style.badge)}>
          <span className={cn('size-1.5 rounded-full', style.dot)} />
          {style.label}
        </span>
      </div>
      {gap.whyItMatters && <p className="text-xs text-text-secondary">{gap.whyItMatters}</p>}
      {gap.learningResources.length > 0 && (
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          {gap.learningResources.map((resource) => (
            <Link
              key={resource}
              href={`https://www.google.com/search?q=${encodeURIComponent(resource)}`}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="text-xs font-medium text-gold hover:underline"
            >
              {resource}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function CareerPathSection() {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.members.getCareerSuggestions.useQuery();
  const generate = trpc.members.generateCareerSuggestions.useMutation({
    onSuccess: () => utils.members.getCareerSuggestions.invalidate(),
  });

  // Recomputed once a minute so the regenerate countdown text actually
  // ticks down rather than freezing at its value from page load — this
  // page has no other reason to re-render on its own.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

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
        <h1 className="font-heading text-xl font-semibold text-foreground">Your Career Path</h1>
        <p className="text-sm text-text-secondary">Complete your profile to get AI-powered career path suggestions.</p>
      </div>
    );
  }

  if (!data.configured) {
    return (
      <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <h1 className="font-heading text-xl font-semibold text-foreground">Your Career Path</h1>
        <p className="text-sm text-text-secondary">
          AI-powered career suggestions aren&apos;t available yet — this feature needs an Anthropic API key that hasn&apos;t been configured.
        </p>
      </div>
    );
  }

  const suggestions = data.suggestions;
  const generatedAtMs = suggestions?.generatedAt ? new Date(suggestions.generatedAt).getTime() : null;
  const msRemaining = generatedAtMs != null ? generatedAtMs + REGENERATE_WINDOW_MS - now : 0;
  const regenerateLocked = msRemaining > 0;
  const currentRoleLabel = suggestions?.currentRole ? `${suggestions.currentRole}${data.company ? ` at ${data.company}` : ''}` : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-2">
            <h1 className="font-heading text-xl font-semibold text-foreground">Your Career Path</h1>
            {currentRoleLabel && (
              <span className="w-fit rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-sm font-medium text-foreground">{currentRoleLabel}</span>
            )}
          </div>
          <Button type="button" disabled={generate.isPending || regenerateLocked} onClick={() => generate.mutate()} className="bg-gold text-foreground hover:bg-gold/85">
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

        {suggestions?.generatedAt && (
          <p className="text-xs text-text-secondary">
            Last generated {new Date(suggestions.generatedAt).toLocaleDateString('en-GB')}
            {regenerateLocked ? ` — you can regenerate in ${formatCountdown(msRemaining)}.` : ' — you can regenerate now.'}
          </p>
        )}
      </div>

      {suggestions && suggestions.suggestedRoles.length > 0 && (
        <div className="flex flex-col gap-4">
          <h2 className="font-heading text-lg font-semibold text-foreground">Next Steps</h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {suggestions.suggestedRoles.map((role, i) => (
              <RoleCard key={`${role.title}-${i}`} role={role} />
            ))}
          </div>

          <div className="rounded-lg border border-border bg-card p-4 shadow-sm sm:p-6">
            <BranchingDiagram currentRoleLabel={suggestions.currentRole ?? 'You'} roles={suggestions.suggestedRoles} />
          </div>
        </div>
      )}

      {suggestions && suggestions.skillGaps.length > 0 && (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
          <h2 className="font-heading text-lg font-semibold text-foreground">Skill Gaps</h2>
          <div className="flex flex-col gap-2">
            {suggestions.skillGaps.map((gap) => (
              <SkillGapCard key={gap.skill} gap={gap} />
            ))}
          </div>
        </div>
      )}

      {suggestions?.actionPlan && (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
          <h2 className="font-heading text-lg font-semibold text-foreground">Action Plan</h2>
          <ActionPlanChecklist actionPlan={suggestions.actionPlan} storageKey={`career-action-plan:${suggestions.generatedAt ?? 'draft'}`} />
        </div>
      )}
    </div>
  );
}
