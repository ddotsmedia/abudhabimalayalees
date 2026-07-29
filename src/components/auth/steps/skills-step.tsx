'use client';

import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { SKILL_PROFICIENCY_VALUES } from '@/server/db/schema/enums';
import { PROFICIENCY_LABELS } from '@/lib/skill-proficiency';
import type { StepProps } from './types';

// Advanced Professional Registration Form — Step 4. Reuses this app's
// existing skills system wholesale (`skills`/`memberSkills`,
// `members.addSkill`/`removeSkill`/`getProfileSkills`/`listSkillsCatalog`,
// `profile.getSkillRecommendations`'s existing deterministic peer/job-
// posting correlation) — no new member_skills table, no new AI-
// suggestion call. The task's own "max 20 skills" is the server's real,
// pre-existing cap of 15 (shared with /complete-profile's own
// SkillsSection) — shown here rather than silently raised, since
// raising it would also change that other page's behavior.
const MAX_SKILLS = 15;

export function SkillsStep({ onNext, onBack }: StepProps) {
  const utils = trpc.useUtils();
  const profile = trpc.members.getOwnProfile.useQuery();
  const memberId = profile.data?.id;
  const mySkills = trpc.members.getProfileSkills.useQuery({ memberId: memberId! }, { enabled: !!memberId });
  const catalog = trpc.members.listSkillsCatalog.useQuery();
  const recommendations = trpc.profile.getSkillRecommendations.useQuery();

  const [skillInput, setSkillInput] = useState('');
  const [proficiency, setProficiency] = useState<(typeof SKILL_PROFICIENCY_VALUES)[number]>('intermediate');
  const [error, setError] = useState<string | null>(null);

  const addSkill = trpc.members.addSkill.useMutation({
    onSuccess: () => utils.members.getProfileSkills.invalidate({ memberId }),
  });
  const removeSkill = trpc.members.removeSkill.useMutation({
    onSuccess: () => utils.members.getProfileSkills.invalidate({ memberId }),
  });
  const updateProfile = trpc.members.updateCompleteProfile.useMutation();

  const currentSkills = mySkills.data ?? [];
  const currentNames = new Set(currentSkills.map((s) => s.name.toLowerCase()));
  const suggestions = (catalog.data ?? []).filter(
    (s) => skillInput.trim().length >= 2 && s.name.toLowerCase().includes(skillInput.trim().toLowerCase()) && !currentNames.has(s.name.toLowerCase())
  );

  async function onAddSkill(name: string) {
    setError(null);
    if (currentSkills.length >= MAX_SKILLS) {
      setError(`You can add up to ${MAX_SKILLS} skills.`);
      return;
    }
    if (!name.trim()) return;
    await addSkill.mutateAsync({ name: name.trim(), proficiencyLevel: proficiency });
    setSkillInput('');
  }

  async function onAddAllRecommended() {
    const toAdd = (recommendations.data?.recommendations ?? []).filter((r) => !currentNames.has(r.name.toLowerCase())).slice(0, MAX_SKILLS - currentSkills.length);
    for (const rec of toAdd) {
      await addSkill.mutateAsync({ name: rec.name });
    }
  }

  async function onContinue() {
    await updateProfile.mutateAsync({ registrationStep: 4 });
    onNext();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="skill-input">Add a skill</Label>
        <div className="relative">
          <Input
            id="skill-input"
            value={skillInput}
            onChange={(e) => setSkillInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void onAddSkill(skillInput);
              }
            }}
            placeholder="e.g. React, Leadership, Arabic"
          />
          {suggestions.length > 0 && (
            <div className="absolute z-10 mt-1 w-full rounded-lg border border-border bg-card shadow-lg">
              {suggestions.slice(0, 6).map((s) => (
                <button key={s.id} type="button" onClick={() => onAddSkill(s.name)} className="block w-full px-3 py-2 text-left text-sm hover:bg-muted">
                  {s.name} {s.category && <span className="text-xs text-text-secondary">· {s.category}</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Label className="text-xs text-text-secondary">Level:</Label>
          <div className="flex gap-1">
            {SKILL_PROFICIENCY_VALUES.map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setProficiency(level)}
                className="rounded-full border px-2 py-0.5 text-xs font-medium"
                style={proficiency === level ? { borderColor: 'var(--gold)', color: 'var(--gold-text)' } : { borderColor: 'var(--border)' }}
              >
                {PROFICIENCY_LABELS[level]}
              </button>
            ))}
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => onAddSkill(skillInput)} disabled={!skillInput.trim() || addSkill.isPending}>
            Add
          </Button>
        </div>
        {error && <p className="text-xs text-error">{error}</p>}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {currentSkills.map((s) => (
          <span key={s.skillId} className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-foreground">
            {s.name}
            {s.proficiencyLevel && <span className="text-text-secondary">· {PROFICIENCY_LABELS[s.proficiencyLevel as (typeof SKILL_PROFICIENCY_VALUES)[number]]}</span>}
            <button type="button" onClick={() => removeSkill.mutate({ skillId: s.skillId })} aria-label={`Remove ${s.name}`}>
              <X className="size-3" />
            </button>
          </span>
        ))}
      </div>

      {currentSkills.length < 3 && <p className="text-xs text-text-secondary">Add at least 3 skills to unlock job matches.</p>}

      {!!recommendations.data?.recommendations.length && (
        <div className="rounded-lg border border-border bg-card p-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
              <Sparkles className="size-3.5" style={{ color: 'var(--gold)' }} />
              Suggested for you
            </p>
            <button type="button" onClick={onAddAllRecommended} className="text-xs font-medium text-gold-text hover:underline">
              Add all
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {recommendations.data.recommendations.map((r) => (
              <button
                key={r.skillId}
                type="button"
                onClick={() => onAddSkill(r.name)}
                className="rounded-full border px-2.5 py-1 text-xs font-medium"
                style={{ borderColor: 'var(--border)' }}
              >
                + {r.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        {onBack && (
          <Button type="button" variant="outline" onClick={onBack}>
            Back
          </Button>
        )}
        <Button type="button" onClick={onContinue} className="ml-auto bg-gold text-gold-foreground hover:bg-gold/85">
          Continue
        </Button>
      </div>
    </div>
  );
}
