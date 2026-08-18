'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Building2, PartyPopper } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { JOB_TYPE_VALUES } from '@/server/db/schema/enums';
import { NOTICE_PERIOD_VALUES, PROFILE_VISIBILITY_VALUES } from '@/server/db/schema/enums';
import { JOB_CATEGORY_VALUES, JOB_CATEGORY_LABELS, WORK_ARRANGEMENT_VALUES, WORK_ARRANGEMENT_LABELS } from '@/lib/job-categories';
import type { StepProps } from './types';

const JOB_TYPE_LABELS: Record<(typeof JOB_TYPE_VALUES)[number], string> = {
  full_time: 'Full-time',
  part_time: 'Part-time',
  contract: 'Contract',
  internship: 'Internship',
  freelance: 'Freelance',
  other: 'Other',
};
const NOTICE_PERIOD_LABELS: Record<(typeof NOTICE_PERIOD_VALUES)[number], string> = {
  immediately: 'Immediately',
  two_weeks: '2 weeks',
  one_month: '1 month',
  three_months: '3 months',
};
const VISIBILITY_LABELS: Record<(typeof PROFILE_VISIBILITY_VALUES)[number], string> = {
  public: 'Public — visible to everyone',
  members_only: 'Members only — visible to signed-in members',
  private: 'Private — hidden from search and directory',
};

function toggleInArray<T>(arr: T[], value: T): T[] {
  return arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];
}

// Advanced Professional Registration Form — Step 6, final step. Employment
// preferences are new columns on `members` (extended
// `updateCompleteProfile`, see that mutation's own comment); visibility
// reuses the pre-existing `members.updateVisibility` (profile_visibility
// enum: public/members_only/private — the task's own "recruiter_only"
// value doesn't exist and wasn't added, see BLOCKERS.md) and agreements
// reuse the pre-existing `profile.updateComplianceStatus`
// (privacy-policy/data-processing, the same two-checkbox contract
// `/complete-profile` already established) rather than a third,
// wizard-only consent system. The completion percentage shown on the
// success screen is `profileCompletenessScore`, computed as a side
// effect of the final `updateCompleteProfile` call this step already
// makes — not a new/third scoring system.
export function PreferencesConfirmationStep({ onBack }: StepProps) {
  const profile = trpc.members.getOwnProfile.useQuery();
  const skills = trpc.members.getProfileSkills.useQuery({ memberId: profile.data?.id ?? '' }, { enabled: !!profile.data?.id });
  const timeline = trpc.profile.getTimeline.useQuery({ memberId: profile.data?.id ?? '' }, { enabled: !!profile.data?.id });

  const [employmentTypes, setEmploymentTypes] = useState<(typeof JOB_TYPE_VALUES)[number][]>([]);
  const [jobCategories, setJobCategories] = useState<(typeof JOB_CATEGORY_VALUES)[number][]>([]);
  const [workArrangements, setWorkArrangements] = useState<(typeof WORK_ARRANGEMENT_VALUES)[number][]>([]);
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');
  const [salaryFlexible, setSalaryFlexible] = useState(false);
  const [noticePeriod, setNoticePeriod] = useState<(typeof NOTICE_PERIOD_VALUES)[number] | null>(null);
  const [visibility, setVisibility] = useState<(typeof PROFILE_VISIBILITY_VALUES)[number]>('public');
  const [openToWork, setOpenToWork] = useState(true);
  const [agreedPrivacy, setAgreedPrivacy] = useState(false);
  const [agreedDataProcessing, setAgreedDataProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedScore, setCompletedScore] = useState<number | null>(null);

  const updateProfile = trpc.members.updateCompleteProfile.useMutation();
  const updateVisibility = trpc.members.updateVisibility.useMutation();
  const updateCompliance = trpc.profile.updateComplianceStatus.useMutation();

  const canSubmit = agreedPrivacy && agreedDataProcessing;

  async function onSubmit() {
    setError(null);
    if (salaryMin && salaryMax && Number(salaryMin) > Number(salaryMax)) {
      setError('Minimum salary expectation must not exceed the maximum.');
      return;
    }

    const result = await updateProfile.mutateAsync({
      employmentTypesInterested: employmentTypes.length > 0 ? employmentTypes : undefined,
      jobCategoriesInterested: jobCategories.length > 0 ? jobCategories : undefined,
      workArrangementsInterested: workArrangements.length > 0 ? workArrangements : undefined,
      salaryExpectationMin: salaryMin ? Number(salaryMin) : undefined,
      salaryExpectationMax: salaryMax ? Number(salaryMax) : undefined,
      salaryExpectationFlexible: salaryFlexible,
      noticePeriod: noticePeriod ?? undefined,
      openToWork,
      // Same "resend it or this call's own omission clears it" gap as
      // personal-details-step.tsx's own comment -- this is the final
      // wizard step's save, so every one of updateCompleteProfile's
      // pre-existing clear-if-omitted fields that an earlier step set
      // (careerLevel in step 1, professionalSummary in step 3) has to
      // be resent here too.
      careerLevel: profile.data?.careerLevel ?? undefined,
      professionalSummary: profile.data?.professionalSummary ?? undefined,
      lookingFor: profile.data?.lookingFor ?? undefined,
      interestsAreas: profile.data?.interestsAreas ?? undefined,
      registrationStep: 6,
    });
    await updateVisibility.mutateAsync({ profileVisibility: visibility });
    await updateCompliance.mutateAsync({ hasAgreedToPrivacyPolicy: agreedPrivacy, hasAgreedToDataProcessing: agreedDataProcessing });
    setCompletedScore(result.profileCompletenessScore);
  }

  if (completedScore != null) {
    return (
      <div className="flex flex-col items-center gap-4 py-4 text-center">
        <PartyPopper className="size-10" style={{ color: 'var(--gold)' }} />
        <h2 className="font-heading text-xl font-semibold text-foreground">Welcome to Abu Dhabi Malayalees!</h2>
        <p className="text-text-secondary">Your profile is live and discoverable.</p>
        <p className="rounded-full bg-muted px-4 py-1.5 text-sm font-medium text-foreground">Profile completion: {completedScore}%</p>
        <div className="flex w-full flex-col gap-2 sm:max-w-xs">
          <Button render={<Link href="/jobs" />} className="bg-gold text-gold-foreground hover:bg-gold/85">
            Browse jobs
          </Button>
          <Button render={<Link href="/profile/verify" />} variant="outline">
            Verify your identity
          </Button>
          <Button render={<Link href="/directory" />} variant="outline">
            Connect with professionals
          </Button>
          {/* Expose Business Registration — real post-signup upsell,
              same success screen this step already renders (not a
              separate /register/success route, which doesn't exist in
              this app; registration completion is this component's own
              completedScore state). Optional, so it's styled the same
              secondary "outline" weight as the other two links here,
              below the primary "Browse jobs" CTA. */}
          <p className="mt-1 text-xs text-text-secondary">Own a business in Abu Dhabi?</p>
          <Button render={<Link href="/business-register" />} variant="outline">
            <Building2 className="size-4" />
            Register your business
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h3 className="mb-2 font-heading text-sm font-semibold text-foreground">Job types interested in</h3>
        <div className="flex flex-wrap gap-1.5">
          {JOB_TYPE_VALUES.map((t) => (
            <Label key={t} className="flex cursor-pointer items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs">
              <Checkbox checked={employmentTypes.includes(t)} onCheckedChange={() => setEmploymentTypes((prev) => toggleInArray(prev, t))} />
              {JOB_TYPE_LABELS[t]}
            </Label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 font-heading text-sm font-semibold text-foreground">Job categories</h3>
        <div className="flex flex-wrap gap-1.5">
          {JOB_CATEGORY_VALUES.map((c) => (
            <Label key={c} className="flex cursor-pointer items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs">
              <Checkbox checked={jobCategories.includes(c)} onCheckedChange={() => setJobCategories((prev) => toggleInArray(prev, c))} />
              {JOB_CATEGORY_LABELS[c]}
            </Label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 font-heading text-sm font-semibold text-foreground">Salary expectations (AED/year)</h3>
        <div className="flex items-center gap-2">
          <Input type="number" placeholder="Min" value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} disabled={salaryFlexible} />
          <span className="text-text-secondary">–</span>
          <Input type="number" placeholder="Max" value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)} disabled={salaryFlexible} />
        </div>
        <Label className="mt-1.5 flex cursor-pointer items-center gap-2 text-xs text-text-secondary">
          <Checkbox checked={salaryFlexible} onCheckedChange={(checked) => setSalaryFlexible(checked === true)} />
          Flexible
        </Label>
      </div>

      <div>
        <h3 className="mb-2 font-heading text-sm font-semibold text-foreground">Work arrangement</h3>
        <div className="flex flex-wrap gap-1.5">
          {WORK_ARRANGEMENT_VALUES.map((w) => (
            <Label key={w} className="flex cursor-pointer items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs">
              <Checkbox checked={workArrangements.includes(w)} onCheckedChange={() => setWorkArrangements((prev) => toggleInArray(prev, w))} />
              {WORK_ARRANGEMENT_LABELS[w]}
            </Label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 font-heading text-sm font-semibold text-foreground">Notice period</h3>
        <div className="flex flex-wrap gap-1.5">
          {NOTICE_PERIOD_VALUES.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setNoticePeriod(n)}
              className="rounded-full border px-2.5 py-1 text-xs font-medium"
              style={noticePeriod === n ? { borderColor: 'var(--gold)', color: 'var(--gold-text)' } : { borderColor: 'var(--border)' }}
            >
              {NOTICE_PERIOD_LABELS[n]}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="font-heading text-sm font-semibold text-foreground">Visibility &amp; notifications</h3>
        <div className="flex flex-col gap-1.5">
          {PROFILE_VISIBILITY_VALUES.map((v) => (
            <Label key={v} className="flex cursor-pointer items-center gap-2 text-sm text-text-secondary">
              <input type="radio" name="visibility" checked={visibility === v} onChange={() => setVisibility(v)} />
              {VISIBILITY_LABELS[v]}
            </Label>
          ))}
        </div>
        <Label className="flex cursor-pointer items-center gap-2 text-sm text-text-secondary">
          <Checkbox checked={openToWork} onCheckedChange={(checked) => setOpenToWork(checked === true)} />
          Show in job matches &amp; receive job recommendations
        </Label>
      </div>

      <div className="rounded-lg border border-border bg-card p-3 text-sm">
        <p className="mb-2 font-medium text-foreground">Summary</p>
        <p className="text-text-secondary">{profile.data?.name} · {profile.data?.occupation ?? 'No headline yet'}</p>
        <p className="text-text-secondary">{skills.data?.length ?? 0} skills · {timeline.data?.length ?? 0} experience/education entries</p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="flex cursor-pointer items-start gap-2 text-sm text-text-secondary">
          <Checkbox checked={agreedPrivacy} onCheckedChange={(checked) => setAgreedPrivacy(checked === true)} />
          I agree to the <Link href="/privacy-policy" className="text-gold-text hover:underline">Privacy Policy</Link>
        </Label>
        <Label className="flex cursor-pointer items-start gap-2 text-sm text-text-secondary">
          <Checkbox checked={agreedDataProcessing} onCheckedChange={(checked) => setAgreedDataProcessing(checked === true)} />
          I agree to the <Link href="/terms-of-service" className="text-gold-text hover:underline">Terms of Service</Link> and data processing
        </Label>
      </div>

      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        {onBack && (
          <Button type="button" variant="outline" onClick={onBack}>
            Back
          </Button>
        )}
        <Button type="button" disabled={!canSubmit || updateProfile.isPending} onClick={onSubmit} className="ml-auto bg-gold text-gold-foreground hover:bg-gold/85 disabled:opacity-50">
          {updateProfile.isPending ? 'Finishing up...' : 'Complete Registration'}
        </Button>
      </div>
    </div>
  );
}
