'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2, UserRound, X } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CAREER_LEVEL_VALUES, SKILL_PROFICIENCY_VALUES } from '@/server/db/schema/enums';
import { computeCompletenessScore, buildCompletenessBreakdown, MAX_ACHIEVABLE_COMPLETENESS } from '@/lib/profile-completeness';
import { CAREER_LEVEL_LABELS, CAREER_LEVEL_DESCRIPTIONS } from '@/lib/career-level';
import { PROFICIENCY_LABELS } from '@/lib/skill-proficiency';
import { RecommendedSkillsSection } from '@/components/profile/recommended-skills-section';
import { PhotoCropModal, type CroppedPhoto } from '@/components/profile/photo-crop-modal';
import { CoverImageSection } from '@/components/profile/cover-image-section';
import { VideoIntroUpload } from '@/components/profile/video-intro-upload';
import { ComplianceSection } from '@/components/profile/compliance-section';
import { CompletionProgressWidget } from '@/components/profile/completion-progress-widget';
import { AiSummaryGenerator } from '@/components/profile/ai-summary-generator';
import { useTranslations } from '@/lib/i18n/context';

const PHOTO_ACCEPTED_TYPES = ['image/jpeg', 'image/png'] as const;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

const MAX_SKILLS = 15;
const SUBMIT_THRESHOLD = 50;

type OwnProfile = {
  id: string;
  name: string;
  photo: string | null;
  photoAltText: string | null;
  uaeArea: string | null;
  careerLevel: string | null;
  professionalSummary: string | null;
  lookingFor: string | null;
  interestsAreas: string | null;
  profileHandle: string | null;
  coverImageUrl: string | null;
  coverImageAttribution: string | null;
  videoIntroUrl: string | null;
  videoIntroThumbnailUrl: string | null;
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
  const { t } = useTranslations();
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

  // Separate mutation instance from HandleSection's own "Claim" button —
  // this one only fires as a fallback from the main submit below, when
  // the member reaches "Save & continue" without ever having claimed a
  // handle (task 3's "allow skip: auto-generated").
  const claimHandleFallback = trpc.members.claimHandle.useMutation({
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
  // Registration Phase 4.3 task 3 — "requires acceptance before account
  // activation." Interpreted as gating this page's own save action
  // (see BLOCKERS.md for why: there's no site-wide "account activation"
  // concept anywhere in this codebase — no session/login gate exists to
  // hook, and building one would be a far bigger, riskier change than a
  // compliance checkbox feature should require). "Skip for now" still
  // bypasses the whole page, same as every other field here — this only
  // blocks "Save & continue" specifically.
  const [complianceAccepted, setComplianceAccepted] = useState(false);

  // Photo: `pendingPhoto` is only set once a file has been picked AND
  // cropped (PhotoCropModal's onConfirm) — the crop step is mandatory,
  // there's no "upload the raw file" path. `cropFile` drives the modal's
  // open state; the alt text input only appears once there's something
  // new to describe, matching the server's own "alt text required only
  // when a new photo is sent" rule.
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState(profile?.photo ?? null);
  const [pendingPhoto, setPendingPhoto] = useState<CroppedPhoto | null>(null);
  const [photoAltText, setPhotoAltText] = useState(profile?.photoAltText ?? '');
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onPhotoFileSelected = (file: File | null) => {
    setPhotoError(null);
    if (!file) return;
    if (!(PHOTO_ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
      setPhotoError(t('completeProfile.errors.photoType'));
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError(t('completeProfile.errors.photoSize'));
      return;
    }
    setCropFile(file);
  };

  // Live preview — same scoring function the server uses, computed from
  // the unsaved form state (photo included, now that it's editable here
  // too) plus the location this page doesn't edit itself (set via
  // /profile) and the live skills count.
  const completenessInputs = {
    photo: photoPreviewUrl,
    uaeArea: profile?.uaeArea ?? null,
    careerLevel: careerLevel || null,
    professionalSummary,
    interestsAreas,
    skillsCount,
  };
  const score = computeCompletenessScore(completenessInputs);
  // Registration Phase 7.1 — the checklist itself now comes from
  // `buildCompletenessBreakdown` (shared with profile.
  // getCompletionProgress on the server), replacing this page's own
  // ad-hoc `missingHere` string list. Compliance acceptance isn't part
  // of it — it's not a scored completeness field, just a separate submit
  // gate ComplianceSection below already makes clear on its own.
  const breakdown = buildCompletenessBreakdown(completenessInputs);
  const canSubmit = score >= SUBMIT_THRESHOLD && complianceAccepted;
  const missingFromProfilePage = !profile?.uaeArea;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaved(false);
    if (pendingPhoto && !photoAltText.trim()) {
      setFormError(t('completeProfile.errors.altTextRequired'));
      return;
    }
    if (!complianceAccepted) {
      setFormError(t('completeProfile.errors.complianceRequired'));
      return;
    }
    if (score < SUBMIT_THRESHOLD) {
      setFormError(`Please fill in a little more: your profile is ${score}% complete, and ${SUBMIT_THRESHOLD}% is needed to save.`);
      return;
    }
    try {
      await saveProfile.mutateAsync({
        careerLevel: careerLevel || undefined,
        professionalSummary: professionalSummary.trim() || undefined,
        lookingFor: lookingFor.trim() || undefined,
        interestsAreas: interestsAreas.trim() || undefined,
        photo: pendingPhoto ?? undefined,
        photoAltText: pendingPhoto ? photoAltText.trim() : undefined,
      });
      setPendingPhoto(null);
      // Task 3's "skip" path — a member who never claimed a handle via
      // HandleSection's own "Claim" button still gets one the moment
      // they actually save the page, auto-generated server-side.
      if (!profile?.profileHandle) {
        await claimHandleFallback.mutateAsync({});
      }
      setSaved(true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t('completeProfile.errors.saveFailed'));
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex flex-col gap-2">
        <CompletionProgressWidget title="Profile completeness" score={score} maxScore={MAX_ACHIEVABLE_COMPLETENESS} breakdown={breakdown} />
        {missingFromProfilePage && (
          <p className="text-xs text-text-secondary">
            Add your location from{' '}
            <Link href="/profile" className="text-gold-text underline">
              your profile page
            </Link>{' '}
            for extra credit.
          </p>
        )}
      </div>

      <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
        <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gold/10 text-gold">
          {photoPreviewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- local data URL or local-storage upload, no configured image domain to optimize against
            <img src={photoPreviewUrl} alt={photoAltText || profile?.photoAltText || ''} className="size-full object-cover" />
          ) : (
            <UserRound className="size-10" strokeWidth={1.5} />
          )}
        </div>
        <div className="flex flex-1 flex-col gap-2">
          <Label htmlFor="photoFile">{t('completeProfile.professionalPhoto')}</Label>
          <input
            id="photoFile"
            ref={fileInputRef}
            type="file"
            accept={PHOTO_ACCEPTED_TYPES.join(',')}
            onChange={(e) => {
              onPhotoFileSelected(e.target.files?.[0] ?? null);
              if (fileInputRef.current) fileInputRef.current.value = '';
            }}
            className="w-full min-w-0 text-sm text-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-gold/10 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-gold-text"
            aria-describedby={photoError ? 'photo-error' : undefined}
          />
          <p className="text-xs text-text-secondary">{t('completeProfile.photoHint')}</p>
          {photoError && (
            <p id="photo-error" role="alert" className="text-sm text-error">
              {photoError}
            </p>
          )}
          {pendingPhoto && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="photoAltText">{t('completeProfile.photoAltLabel')}</Label>
              <Input
                id="photoAltText"
                value={photoAltText}
                onChange={(e) => setPhotoAltText(e.target.value)}
                maxLength={300}
                placeholder={t('completeProfile.photoAltPlaceholder')}
                required
              />
            </div>
          )}
        </div>
      </div>

      <PhotoCropModal
        file={cropFile}
        onCancel={() => setCropFile(null)}
        onConfirm={(result) => {
          setPendingPhoto(result);
          setPhotoPreviewUrl(`data:${result.contentType};base64,${result.dataBase64}`);
          setCropFile(null);
        }}
      />

      <HandleSection currentHandle={profile?.profileHandle ?? null} />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="careerLevel">{t('completeProfile.careerLevel')}</Label>
        <Select value={careerLevel} onValueChange={(v) => setCareerLevel((v as typeof careerLevel) || '')}>
          <SelectTrigger id="careerLevel" className="w-full">
            <SelectValue placeholder={t('completeProfile.careerLevelPlaceholder')} />
          </SelectTrigger>
          <SelectContent>
            {CAREER_LEVEL_VALUES.map((level) => (
              <SelectItem key={level} value={level}>
                {CAREER_LEVEL_LABELS[level]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {careerLevel && <p className="text-xs text-text-secondary">{CAREER_LEVEL_DESCRIPTIONS[careerLevel]}</p>}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="professionalSummary">{t('completeProfile.professionalSummary')}</Label>
        <AiSummaryGenerator careerLevel={careerLevel} onGenerated={setProfessionalSummary} />
        <Textarea
          id="professionalSummary"
          value={professionalSummary}
          onChange={(e) => setProfessionalSummary(e.target.value)}
          rows={3}
          maxLength={500}
          placeholder={t('completeProfile.professionalSummaryPlaceholder')}
        />
        <span className="self-end text-xs text-text-secondary">{professionalSummary.length}/500</span>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="lookingFor">{t('completeProfile.lookingFor')}</Label>
        <Input
          id="lookingFor"
          value={lookingFor}
          onChange={(e) => setLookingFor(e.target.value)}
          maxLength={500}
          placeholder={t('completeProfile.lookingForPlaceholder')}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="interestsAreas">{t('completeProfile.interestsAreas')}</Label>
        <Textarea
          id="interestsAreas"
          value={interestsAreas}
          onChange={(e) => setInterestsAreas(e.target.value)}
          rows={2}
          maxLength={1000}
          placeholder={t('completeProfile.interestsAreasPlaceholder')}
        />
      </div>

      <SkillsSection skills={mySkills.data ?? []} isLoading={mySkills.isLoading && !!profile?.id} />

      {profile?.id && <RecommendedSkillsSection />}

      {/* Registration Phase 6.2 task 3's "optional step" — auto-saves
          independently (same pattern as SkillsSection/ComplianceSection
          above), never gates "Save & continue" or "Skip for now". Only
          shown once a member row exists (profile.id), since a brand-new
          visitor who hasn't saved anything yet has nowhere for
          uploadCoverImage to attach a cover to — see BLOCKERS.md. */}
      <div className="flex flex-col gap-1.5">
        <p className="text-xs text-text-secondary">This step is entirely optional — skip it any time.</p>
        {profile?.id ? (
          <CoverImageSection
            target={{ type: 'member' }}
            coverImageUrl={profile.coverImageUrl}
            coverImageAttribution={profile.coverImageAttribution}
            subjectName={profile.name}
            onSaved={() => utils.members.getOwnProfile.invalidate()}
          />
        ) : (
          <p className="text-xs text-text-secondary">Save your profile once below, then come back to add a cover photo.</p>
        )}
      </div>

      {/* Profile Enhancement Phase 2.1 task 5's own "/complete-profile
          has 'Add Video Intro' button" — same optional, requires-an-
          existing-member-row placement as CoverImageSection right
          above (auto-saves independently, never gates the main
          submit). */}
      <div className="flex flex-col gap-1.5">
        <p className="text-xs text-text-secondary">This step is entirely optional — skip it any time.</p>
        {profile?.id ? (
          <VideoIntroUpload
            videoUrl={profile.videoIntroUrl}
            videoThumbnailUrl={profile.videoIntroThumbnailUrl}
            onSaved={() => utils.members.getOwnProfile.invalidate()}
          />
        ) : (
          <p className="text-xs text-text-secondary">Save your profile once below, then come back to add a video intro.</p>
        )}
      </div>

      <ComplianceSection onStatusChange={setComplianceAccepted} />

      {formError && (
        <p role="alert" className="text-sm text-error">
          {formError}
        </p>
      )}
      {saved && (
        <p aria-live="polite" className="flex items-center gap-1.5 text-sm text-success">
          <CheckCircle2 className="size-4" />
          {t('completeProfile.profileSaved')}
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button
          type="submit"
          disabled={saveProfile.isPending}
          className="w-full bg-gold text-gold-foreground hover:bg-gold/85 disabled:opacity-50 sm:w-auto"
        >
          {saveProfile.isPending ? t('completeProfile.saving') : t('completeProfile.saveAndContinue')}
        </Button>
        <Button type="button" variant="ghost" render={<Link href="/" />} className="w-full text-text-secondary sm:w-auto">
          {t('completeProfile.skipForNow')}
        </Button>
      </div>
      {!canSubmit && (
        <p className="text-xs text-text-secondary">
          Fill in at least {SUBMIT_THRESHOLD}% ({MAX_ACHIEVABLE_COMPLETENESS}% max) to save, or skip and finish later from{' '}
          <Link href="/profile" className="text-gold-text underline">
            your profile
          </Link>
          . Skipping leaves your directory profile incomplete — some members may see less about you.
        </p>
      )}
    </form>
  );
}

const HANDLE_DEBOUNCE_MS = 400;
const HANDLE_UNAVAILABLE_REASONS: Record<string, string> = {
  invalid: '3-20 characters: lowercase letters, numbers, underscores only.',
  reserved: 'That handle is reserved.',
  taken: 'Already taken.',
};

// Registration Phase 2.4 — claims immediately via its own mutation (same
// "instant, not part of the big form submit" pattern as SkillsSection),
// so picking a handle doesn't require filling in the rest of the page
// first. A member who skips this entirely still gets one automatically
// when they hit "Save & continue" — see the fallback in the parent's
// onSubmit above.
function HandleSection({ currentHandle }: { currentHandle: string | null }) {
  const utils = trpc.useUtils();
  const [handleInput, setHandleInput] = useState(currentHandle ?? '');
  const [debouncedHandle, setDebouncedHandle] = useState(currentHandle ?? '');
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimed, setClaimed] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setDebouncedHandle(handleInput.trim().toLowerCase()), HANDLE_DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [handleInput]);

  const availability = trpc.members.checkHandleAvailability.useQuery(
    { handle: debouncedHandle },
    { enabled: debouncedHandle.length >= 3 }
  );
  const claimHandle = trpc.members.claimHandle.useMutation({
    onSuccess: () => {
      utils.members.getOwnProfile.invalidate();
      setClaimed(true);
    },
  });

  const onClaim = async () => {
    setClaimError(null);
    setClaimed(false);
    try {
      await claimHandle.mutateAsync({ handle: debouncedHandle });
    } catch (err) {
      setClaimError(err instanceof Error ? err.message : 'Could not claim that handle.');
    }
  };

  const showStatus = handleInput.trim().length >= 3 && debouncedHandle === handleInput.trim().toLowerCase() && !availability.isFetching;
  const isAvailable = availability.data?.available === true;
  const reason = availability.data && !availability.data.available ? availability.data.reason : null;
  // Host, not a hardcoded domain — this app is still live-routed on
  // preview.abudhabimalayalees.com and an sslip.io host too (see
  // CLAUDE.md); window.location.host reflects whichever one the member
  // is actually using. Falls back to the real domain during SSR, before
  // window exists.
  const siteHost = typeof window !== 'undefined' ? window.location.host : 'abudhabimalayalees.com';

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="handle">Your profile URL</Label>
      <div className="flex items-center gap-2">
        <span className="text-sm text-text-secondary">{siteHost}/</span>
        <div className="relative flex-1">
          <Input
            id="handle"
            value={handleInput}
            onChange={(e) => {
              setHandleInput(e.target.value);
              setClaimed(false);
              setClaimError(null);
            }}
            maxLength={20}
            placeholder="your-handle"
            className="pe-7"
            aria-invalid={showStatus && !isAvailable}
            aria-describedby={showStatus && reason ? 'handle-reason' : undefined}
          />
          {showStatus && (
            <span className="absolute top-1/2 end-2 -translate-y-1/2">
              {isAvailable ? (
                <>
                  <CheckCircle2 className="size-4 text-success" />
                  <span className="sr-only">Handle available</span>
                </>
              ) : (
                <X className="size-4 text-error" />
              )}
            </span>
          )}
          {!showStatus && handleInput.trim().length >= 3 && availability.isFetching && (
            <Loader2 className="absolute top-1/2 end-2 size-4 -translate-y-1/2 animate-spin text-text-secondary" />
          )}
        </div>
        <Button type="button" variant="outline" disabled={!isAvailable || !showStatus || claimHandle.isPending} onClick={onClaim}>
          {claimHandle.isPending ? 'Claiming...' : 'Claim'}
        </Button>
      </div>
      {showStatus && reason && (
        <p id="handle-reason" role="alert" className="text-xs text-error">
          {HANDLE_UNAVAILABLE_REASONS[reason] ?? 'Not available.'}
        </p>
      )}
      {claimError && (
        <p role="alert" className="text-xs text-error">
          {claimError}
        </p>
      )}
      {claimed && (
        <p aria-live="polite" className="flex items-center gap-1.5 text-xs text-success">
          <CheckCircle2 className="size-3.5" />
          Claimed! Your profile is now at {siteHost}/{debouncedHandle}
        </p>
      )}
      {currentHandle && !claimed && (
        <p className="text-xs text-text-secondary">Current URL: {siteHost}/{currentHandle}</p>
      )}
      {!currentHandle && (
        <p className="text-xs text-text-secondary">
          Skip this and we&apos;ll generate one for you automatically when you save.
        </p>
      )}
    </div>
  );
}

type ProfileSkill = { skillId: string; name: string; slug: string; proficiencyLevel: string | null };

// Adds/removes hit their own mutations immediately (see the comment where
// this is rendered) — there's no local "unsaved" skill state to manage,
// the list shown here always reflects what's actually persisted.
function SkillsSection({ skills, isLoading }: { skills: ProfileSkill[]; isLoading: boolean }) {
  const { t } = useTranslations();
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
      <Label htmlFor="skillSearch">{t('completeProfile.skillsLabel')} ({skills.length}/{MAX_SKILLS})</Label>
      <div className="relative">
        <div className="flex gap-2">
          <Input
            id="skillSearch"
            role="combobox"
            aria-expanded={suggestions.length > 0}
            aria-controls="skill-suggestions"
            aria-autocomplete="list"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addByName(suggestions[0]?.name ?? query);
              }
            }}
            placeholder={atLimit ? `Maximum ${MAX_SKILLS} skills reached` : t('completeProfile.skillsSearchPlaceholder')}
            disabled={atLimit}
          />
          <Button
            type="button"
            variant="outline"
            disabled={atLimit || !query.trim() || addSkill.isPending}
            onClick={() => addByName(query)}
          >
            {t('completeProfile.addSkill')}
          </Button>
        </div>
        {suggestions.length > 0 && (
          <ul id="skill-suggestions" role="listbox" className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-border bg-card shadow-md">
            {suggestions.map((s) => (
              <li key={s.id} role="option" aria-selected="false">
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
      {skillError && (
        <p role="alert" className="text-sm text-error">
          {skillError}
        </p>
      )}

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
                <SelectTrigger aria-label="Set level" className="h-8 w-36 text-xs">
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
