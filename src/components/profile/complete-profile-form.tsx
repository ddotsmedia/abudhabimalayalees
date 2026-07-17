'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CAREER_LEVEL_VALUES } from '@/server/db/schema/enums';
import { computeCompletenessScore, MAX_ACHIEVABLE_COMPLETENESS } from '@/lib/profile-completeness';

const CAREER_LEVEL_LABELS: Record<(typeof CAREER_LEVEL_VALUES)[number], string> = {
  entry: 'Entry level',
  mid: 'Mid level',
  senior: 'Senior level',
  exec: 'Executive',
  entrepreneur: 'Entrepreneur / founder',
};

const SUBMIT_THRESHOLD = 50;

type OwnProfile = {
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
  // itself (already set via /profile, if at all).
  const score = computeCompletenessScore({
    photo: profile?.photo ?? null,
    uaeArea: profile?.uaeArea ?? null,
    careerLevel: careerLevel || null,
    professionalSummary,
    interestsAreas,
  });
  const canSubmit = score >= SUBMIT_THRESHOLD;
  const missingHere = [
    !careerLevel && 'career level',
    !professionalSummary.trim() && 'a professional summary',
    !interestsAreas.trim() && 'your areas of interest',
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
          Fill in at least {SUBMIT_THRESHOLD}% ({MAX_ACHIEVABLE_COMPLETENESS}% max for now) to save, or skip and finish later from{' '}
          <Link href="/profile" className="text-gold underline">
            your profile
          </Link>
          . Skipping leaves your directory profile incomplete — some members may see less about you.
        </p>
      )}
    </form>
  );
}
