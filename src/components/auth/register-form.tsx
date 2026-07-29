'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardDescription } from '@/components/ui/card';
import { authClient } from '@/lib/auth-client';
import { trpc } from '@/lib/trpc/client';
import { useRegistrationWizardStore, TOTAL_STEPS } from '@/lib/stores/registration-wizard-store';
import { RoleSelectionStep } from '@/components/auth/steps/role-selection-step';
import { ProfileImportStep } from '@/components/auth/steps/profile-import-step';
import { PersonalDetailsStep } from '@/components/auth/steps/personal-details-step';
import { SkillsStep } from '@/components/auth/steps/skills-step';
import { ExperienceEducationStep } from '@/components/auth/steps/experience-education-step';
import { PreferencesConfirmationStep } from '@/components/auth/steps/preferences-confirmation-step';

const STEP_TITLES = ['Choose your role', 'Import your profile', 'Personal details', 'Skills & expertise', 'Experience & education', 'Preferences & confirmation'];

// Advanced Professional Registration Form — replaces the prior single-
// step name/email/password form with a 6-step wizard. Step 1 folds in
// this form's original account-creation fields (name/email/password/
// hCaptcha, unchanged flow) alongside the task's own new role selection
// — see role-selection-step.tsx's own comment for why. Steps 2-6 each
// progressively save into this app's EXISTING profile infrastructure
// (career_timeline, skills/memberSkills, updateCompleteProfile,
// profile-completeness scoring, LinkedIn import) rather than a second,
// parallel data model — see BLOCKERS.md for the full reconciliation
// against the task's own literal (and substantially duplicate)
// schema/table list.
//
// Resuming: `members.registrationStep` (persisted after every step's
// save) is read on mount for an already-signed-in visitor who abandoned
// mid-wizard and comes back to /register directly, landing them back
// where they left off rather than restarting at step 1 (which would try
// to create a second account). A visitor who already finished
// (registrationStep === 6) sees a plain "you're already registered"
// message instead of the wizard. `/complete-profile` itself is
// untouched and still exists as the separate entry point OAuth signups
// land on (Better Auth's `newUserCallbackURL`) and for anyone revisiting
// to edit later — retiring/redirecting it is a larger, riskier change
// than this task needs (see BLOCKERS.md).
export function RegisterForm() {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const profile = trpc.members.getOwnProfile.useQuery(undefined, { enabled: !!session?.user });
  const currentStep = useRegistrationWizardStore((s) => s.currentStep);
  const setStep = useRegistrationWizardStore((s) => s.setStep);
  const goNext = useRegistrationWizardStore((s) => s.goNext);
  const goBack = useRegistrationWizardStore((s) => s.goBack);

  // Render-phase adjustment (not a useEffect + setState body — this
  // repo's own `react-hooks/set-state-in-effect` rule rejects that, see
  // advanced-search-browser.tsx's own established fix for the same
  // pattern) — runs once profile data lands for an already-signed-in
  // visitor, jumping the wizard to their real saved step.
  const [prevProfileData, setPrevProfileData] = useState(profile.data);
  if (profile.data !== prevProfileData) {
    setPrevProfileData(profile.data);
    if (profile.data && profile.data.registrationStep < TOTAL_STEPS) setStep(profile.data.registrationStep);
  }

  if (sessionPending) return null;

  if (session?.user && profile.data && profile.data.registrationStep >= TOTAL_STEPS) {
    return (
      <Card className="w-full max-w-sm rounded-lg shadow-sm ring-border">
        <CardHeader>
          <h1 className="font-heading text-xl leading-snug font-medium text-foreground">You&apos;re already registered</h1>
          <CardDescription>Your profile is already set up.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/dashboard" className="font-medium text-gold-text hover:underline">
            Go to your dashboard
          </Link>
        </CardContent>
      </Card>
    );
  }

  const effectiveStep = session?.user ? currentStep : 1;

  return (
    <Card className="w-full max-w-2xl rounded-lg shadow-sm ring-border">
      <CardHeader>
        <h1 className="font-heading text-xl leading-snug font-medium text-foreground">Join the community</h1>
        <CardDescription>{STEP_TITLES[effectiveStep - 1]}</CardDescription>
        <div className="mt-2 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-gold transition-all duration-300" style={{ width: `${(effectiveStep / TOTAL_STEPS) * 100}%` }} />
          </div>
          <span className="shrink-0 text-xs text-text-secondary">
            Step {effectiveStep} of {TOTAL_STEPS}
          </span>
        </div>
      </CardHeader>
      <CardContent>
        {effectiveStep === 1 && <RoleSelectionStep onNext={goNext} />}
        {effectiveStep === 2 && <ProfileImportStep onNext={goNext} onBack={goBack} />}
        {effectiveStep === 3 && <PersonalDetailsStep onNext={goNext} onBack={goBack} />}
        {effectiveStep === 4 && <SkillsStep onNext={goNext} onBack={goBack} />}
        {effectiveStep === 5 && <ExperienceEducationStep onNext={goNext} onBack={goBack} />}
        {effectiveStep === 6 && <PreferencesConfirmationStep onNext={() => {}} onBack={goBack} />}
      </CardContent>
    </Card>
  );
}
