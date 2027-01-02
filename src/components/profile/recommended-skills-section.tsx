'use client';

import { useState } from 'react';
import { Sparkles, Plus } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { SKILL_PROFICIENCY_VALUES } from '@/server/db/schema/enums';
import { PROFICIENCY_LABELS } from '@/lib/skill-proficiency';
import type { SkillRecommendation } from '@/lib/skill-recommendations';

// Profile Enhancement Phase 1.3 task 4 — brief says "/dashboard/profile
// shows Recommended Skills," but no such route exists in this app: the
// Dashboard's own "My Profile" tab is just a link out to /profile, and
// skills themselves are only ever managed on /complete-profile
// (SkillsSection). Same reconciliation Registration Phase 7.1 already
// made for its own completion widget placement — see BLOCKERS.md.
// Placed directly below SkillsSection so "click + Add" acts on the same
// live skill list the member is already looking at.
function RecommendedSkillCard({ rec, onAdded }: { rec: SkillRecommendation; onAdded: () => void }) {
  const [proficiencyLevel, setProficiencyLevel] = useState<(typeof SKILL_PROFICIENCY_VALUES)[number]>('beginner');
  const [error, setError] = useState<string | null>(null);
  const addSkill = trpc.members.addSkill.useMutation({
    onSuccess: onAdded,
    onError: (err) => setError(err.message || 'Could not add that skill.'),
  });

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-foreground">{rec.name}</p>
          <span className="rounded-full bg-gold/10 px-2 py-0.5 text-xs font-medium text-gold-text">{rec.confidence}% match</span>
        </div>
        <p className="text-xs text-text-secondary">{rec.reason}</p>
        {error && (
          <p role="alert" className="text-xs text-error">
            {error}
          </p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <Select value={proficiencyLevel} onValueChange={(v) => setProficiencyLevel(v as typeof proficiencyLevel)}>
          <SelectTrigger aria-label="Level" className="h-8 w-32 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SKILL_PROFICIENCY_VALUES.map((level) => (
              <SelectItem key={level} value={level}>
                {PROFICIENCY_LABELS[level]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={addSkill.isPending}
          onClick={() => {
            setError(null);
            addSkill.mutate({ name: rec.name, proficiencyLevel });
          }}
        >
          <Plus className="size-3.5" />
          {addSkill.isPending ? 'Adding…' : 'Add'}
        </Button>
      </div>
    </div>
  );
}

export function RecommendedSkillsSection() {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.profile.getSkillRecommendations.useQuery();

  // Recomputes live (no cache to invalidate stale-only) — the just-added
  // skill drops out because it's now in heldSkillIds, and whatever ranked
  // next takes its place, satisfying the brief's own "recommendation
  // disappears, new recommendations appear" verification step.
  const onAdded = () => {
    utils.profile.getSkillRecommendations.invalidate();
    utils.members.getProfileSkills.invalidate();
    utils.members.getOwnProfile.invalidate();
  };

  if (isLoading) return <Skeleton className="h-20 rounded-lg" />;
  // No fabricated empty-state nudge on top of SkillsSection's own —
  // a member with no career_level/occupation set yet, or too little
  // peer/job-market data to correlate against, honestly has nothing to
  // show here rather than a padded placeholder list.
  if (!data?.hasProfile || data.recommendations.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
        <Sparkles className="size-4 text-gold" />
        Recommended Skills
      </p>
      <div className="flex flex-col gap-2">
        {data.recommendations.map((rec) => (
          <RecommendedSkillCard key={rec.skillId} rec={rec} onAdded={onAdded} />
        ))}
      </div>
    </div>
  );
}
