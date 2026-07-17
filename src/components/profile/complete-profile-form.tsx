'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { CheckCircle2, X } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CAREER_LEVEL_VALUES, SKILL_PROFICIENCY_VALUES } from '@/server/db/schema/enums';
import { computeCompletenessScore, MAX_ACHIEVABLE_COMPLETENESS } from '@/lib/profile-completeness';

const CAREER_LEVEL_LABELS: Record<(typeof CAREER_LEVEL_VALUES)[number], string> = {
  entry: 'Entry level',
  mid: 'Mid level',
  senior: 'Senior level',
  exec: 'Executive',
  entrepreneur: 'Entrepreneur / founder',
};

const PROFICIENCY_LABELS: Record<(typeof SKILL_PROFICIENCY_VALUES)[number], string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  expert: 'Expert',
};

const MAX_SKILLS = 15;
const SUBMIT_THRESHOLD = 50;

type OwnProfile = {
  id: string;
  photo: string | null;
  uaeArea: string | null;
  careerLevel: string | null;
  professionalSummary: string | null;
  lookingFor: string | null;
  interestsAreas: string | null;
};

export function CompleteProfileForm() {
  const { data: profile, isLoading } = trpc.members.getOwnProfile.useQuery();

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <Skeleton className="h-3 rounded-full" />
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-10 rounded-lg" />
        ))}
      </div>
    );
  }

  return <CompleteProfileFormFields profile={profile as OwnProfile | null} />;
}

function CompleteProfileFormFields({ profile }: { profile: OwnProfile | null }) {
  const utils = trpc.useUtils();
  const saveProfile = trpc.members.updateCompleteProfile.useMutation({
    onSuccess: () => utils.members.getOwnProfile.invalidate(),
  });

  // Skills are added/removed immediately via their own mutations (not part
  // of this form's submit), same reasoning as ProfileVisibilitySection
  // being a separate section from ProfileForm — addSkill/removeSkill are
  // their own protected procedures, not fields on updateCompleteProfile's
  // input. Owned here (not inside SkillsSection) because the score preview
  // above needs the live count too.
  const mySkills = trpc.members.getProfileSkills.useQuery({ memberId: profile?.id ?? '' }, { enabled: !!profile?.id });
  const skillsCount = mySkills.data?.length ?? 0;

  const [careerLevel, setCareerLevel] = useState<(typeof CAREER_LEVEL_VALUES)[number] | ''>(
    (profile?.careerLevel as (typeof CAREER_LEVEL_VALUES)[number]) ?? ''
  );
  const [professionalSummary, setProfessionalSummary] = useState(profile?.professionalSummary ?? '');
  const [lookingFor, setLookingFor] = useState(profile?.lookingFor ?? '');
  const [interestsAreas, setInterestsAreas] = useState(profile?.interestsAreas ?? '');
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Live preview — same scoring function the server uses, computed from
  // the unsaved form state plus the photo/location this page doesn't edit
  // itself (already set via /profile, if at all) and the live skills count.
  const score = computeCompletenessScore({
    photo: profile?.photo ?? null,
    uaeArea: profile?.uaeArea ?? null,
    careerLevel: careerLevel || null,
    professionalSummary,
    interestsAreas,
    skillsCount,
  });
  const canSubmit = score >= SUBMIT_THRESHOLD;
  const missingHere = [
    !careerLevel && 'career level',
    !professionalSummary.trim() && 'a professional summary',
    !interestsAreas.trim() && 'your areas of interest',
    skillsCount === 0 && 'at least one skill',
  ].filter((v): v is string => Boolean(v));
  const missingFromProfilePage = !profile?.photo || !profile?.uaeArea;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaved(false);
    try {
      await saveProfile.mutateAsync({
        careerLevel: careerLevel || undefined,
        professionalSummary: professionalSummary.trim() || undefined,
        lookingFor: lookingFor.trim() || undefined,
        interestsAreas: interestsAreas.trim() || undefined,
      });
      setSaved(true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save your profile. Check your inputs.');
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-foreground">Profile completeness</span>
          <span className="text-text-secondary">{score}% complete</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-border">
          <div
            className="h-full rounded-full bg-gold transition-[width] duration-300"
            style={{ width: `${Math.min(100, score)}%` }}
          />
        </div>
        {(missingHere.length > 0 || missingFromProfilePage) && (
          <p className="text-xs text-text-secondary">
            {missingHere.length > 0 && <>Still missing: {missingHere.join(', ')}. </>}
            {missingFromProfilePage && (
              <>
                Add a photo and location from{' '}
                <Link href="/profile" className="text-gold underline">
                  your profile page
                </Link>{' '}
                for extra credit.
              </>
            )}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Career level</Label>
        <Select value={careerLevel} onValueChange={(v) => setCareerLevel((v as typeof careerLevel) || '')}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Choose your career stage" />
          </SelectTrigger>
          <SelectContent>
            {CAREER_LEVEL_VALUES.map((level) => (
              <SelectItem key={level} value={level}>
                {CAREER_LEVEL_LABELS[level]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="professionalSummary">Professional summary</Label>
        <Textarea
          id="professionalSummary"
          value={professionalSummary}
          onChange={(e) => setProfessionalSummary(e.target.value)}
          rows={3}
          maxLength={200}
          placeholder="A couple of sentences about what you do"
        />
        <span className="self-end text-xs text-text-secondary">{professionalSummary.length}/200</span>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="lookingFor">What are you looking for?</Label>
        <Input
          id="lookingFor"
          value={lookingFor}
          onChange={(e) => setLookingFor(e.target.value)}
          maxLength={500}
          placeholder="e.g. mentorship, job leads, business partners"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="interestsAreas">Areas of interest</Label>
        <Textarea
          id="interestsAreas"
          value={interestsAreas}
          onChange={(e) => setInterestsAreas(e.target.value)}
          rows={2}
          maxLength={1000}
          placeholder="e.g. real estate, tech startups, community events"
        />
      </div>

      <SkillsSection skills={mySkills.data ?? []} isLoading={mySkills.isLoading && !!profile?.id} />

      {formError && <p className="text-sm text-error">{formError}</p>}
      {saved && (
        <p className="flex items-center gap-1.5 text-sm text-gold">
          <CheckCircle2 className="size-4" />
          Profile saved.
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button
          type="submit"
          disabled={!canSubmit || saveProfile.isPending}
          className="w-full bg-gold text-foreground hover:bg-gold/85 disabled:opacity-50 sm:w-auto"
        >
          {saveProfile.isPending ? 'Saving...' : 'Save & continue'}
        </Button>
        <Button type="button" variant="ghost" render={<Link href="/" />} className="w-full text-text-secondary sm:w-auto">
          Skip for now
        </Button>
      </div>
      {!canSubmit && (
        <p className="text-xs text-text-secondary">
          Fill in at least {SUBMIT_THRESHOLD}% ({MAX_ACHIEVABLE_COMPLETENESS}% max) to save, or skip and finish later from{' '}
          <Link href="/profile" className="text-gold underline">
            your profile
          </Link>
          . Skipping leaves your directory profile incomplete — some members may see less about you.
        </p>
      )}
    </form>
  );
}

type ProfileSkill = { skillId: string; name: string; slug: string; proficiencyLevel: string | null };

// Adds/removes hit their own mutations immediately (see the comment where
// this is rendered) — there's no local "unsaved" skill state to manage,
// the list shown here always reflects what's actually persisted.
function SkillsSection({ skills, isLoading }: { skills: ProfileSkill[]; isLoading: boolean }) {
  const utils = trpc.useUtils();
  const catalog = trpc.members.listSkillsCatalog.useQuery();
  const addSkill = trpc.members.addSkill.useMutation({
    onSuccess: () => {
      utils.members.getOwnProfile.invalidate();
      utils.members.getProfileSkills.invalidate();
    },
  });
  const removeSkill = trpc.members.removeSkill.useMutation({
    onSuccess: () => {
      utils.members.getOwnProfile.invalidate();
      utils.members.getProfileSkills.invalidate();
    },
  });

  const [query, setQuery] = useState('');
  const [skillError, setSkillError] = useState<string | null>(null);

  const addedSlugs = useMemo(() => new Set(skills.map((s) => s.slug)), [skills]);
  const suggestions = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term || !catalog.data) return [];
    return catalog.data.filter((s) => !addedSlugs.has(s.slug) && s.name.toLowerCase().includes(term)).slice(0, 8);
  }, [query, catalog.data, addedSlugs]);

  const atLimit = skills.length >= MAX_SKILLS;

  const addByName = async (name: string) => {
    setSkillError(null);
    const trimmed = name.trim();
    if (!trimmed) return;
    if (atLimit) {
      setSkillError(`You can add up to ${MAX_SKILLS} skills.`);
      return;
    }
    try {
      await addSkill.mutateAsync({ name: trimmed });
      setQuery('');
    } catch (err) {
      setSkillError(err instanceof Error ? err.message : 'Could not add that skill.');
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="skillSearch">Skills ({skills.length}/{MAX_SKILLS})</Label>
      <div className="relative">
        <div className="flex gap-2">
          <Input
            id="skillSearch"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addByName(suggestions[0]?.name ?? query);
              }
            }}
            placeholder={atLimit ? `Maximum ${MAX_SKILLS} skills reached` : 'Search or type a skill, e.g. Project Management'}
            disabled={atLimit}
          />
          <Button
            type="button"
            variant="outline"
            disabled={atLimit || !query.trim() || addSkill.isPending}
            onClick={() => addByName(query)}
          >
            Add
          </Button>
        </div>
        {suggestions.length > 0 && (
          <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-border bg-card shadow-md">
            {suggestions.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => addByName(s.name)}
                  className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-muted"
                >
                  <span>{s.name}</span>
                  {s.category && <span className="text-xs text-text-secondary">{s.category}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {skillError && <p className="text-sm text-error">{skillError}</p>}

      {isLoading ? (
        <Skeleton className="h-9 rounded-lg" />
      ) : skills.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {skills.map((s) => (
            <li key={s.skillId} className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2">
              <span className="flex-1 text-sm text-foreground">{s.name}</span>
              <Select
                value={s.proficiencyLevel ?? ''}
                onValueChange={(v) => addSkill.mutate({ name: s.name, proficiencyLevel: v as (typeof SKILL_PROFICIENCY_VALUES)[number] })}
              >
                <SelectTrigger className="h-8 w-36 text-xs">
                  <SelectValue placeholder="Set level" />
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
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${s.name}`}
                disabled={removeSkill.isPending}
                onClick={() => removeSkill.mutate({ skillId: s.skillId })}
              >
                <X className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-text-secondary">No skills added yet.</p>
      )}
    </div>
  );
}
