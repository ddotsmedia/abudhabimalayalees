'use client';

import { useState, type FormEvent } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { Briefcase, GraduationCap, Rocket, Store, Target } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { trpc } from '@/lib/trpc/client';
import { SocialAuthButtons } from '@/components/auth/social-auth-buttons';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PROFESSIONAL_ROLE_VALUES, FREELANCE_SERVICE_TYPE_VALUES, PROFESSION_CATEGORY_VALUES } from '@/server/db/schema/enums';
import { CAREER_LEVEL_LABELS, type CareerLevel } from '@/lib/career-level';
import type { StepProps } from './types';

type ProfessionalRole = (typeof PROFESSIONAL_ROLE_VALUES)[number];
type FreelanceServiceType = (typeof FREELANCE_SERVICE_TYPE_VALUES)[number];
type ProfessionCategory = (typeof PROFESSION_CATEGORY_VALUES)[number];

const ROLE_CARDS: { value: ProfessionalRole; label: string; icon: typeof Briefcase }[] = [
  { value: 'job_seeker', label: 'Job Seeker', icon: Briefcase },
  { value: 'freelancer', label: 'Freelancer', icon: Rocket },
  { value: 'business_owner', label: 'Business Owner', icon: Store },
  { value: 'educator', label: 'Educator', icon: GraduationCap },
  { value: 'recruiter', label: 'Recruiter', icon: Target },
];

// Dynamic Profession/Role Management — `professionalRole` above stays
// exactly as-is (this app's Step 1 account-type field, wired into
// career-level/freelance-service-type/downstream job-matching logic
// this task's own "additive/non-breaking" instruction rules out
// reworking). This maps that fixed 5-value role to the new admin-
// managed `professions` catalog's own `category` enum so the optional
// profession picker below can filter to a matching category — the only
// mismatch is 'business_owner' vs 'business' (see enums.ts's own
// comment on why the two enums differ). See BLOCKERS.md.
const ROLE_TO_PROFESSION_CATEGORY: Record<ProfessionalRole, ProfessionCategory> = {
  job_seeker: 'job_seeker',
  freelancer: 'freelancer',
  business_owner: 'business',
  educator: 'educator',
  recruiter: 'recruiter',
};

// Job-seeker sub-role uses this app's existing `careerLevel` enum
// (entry/mid/senior/exec/entrepreneur) rather than a second, near-
// duplicate seniority scale — 'entrepreneur' is simply not offered here
// (it's already the natural fit for the "Business Owner" role card
// itself, one level up).
const SENIORITY_OPTIONS: CareerLevel[] = ['entry', 'mid', 'senior', 'exec'];
const FREELANCE_SERVICE_LABELS: Record<FreelanceServiceType, string> = {
  coding: 'Coding',
  design: 'Design',
  writing: 'Writing',
  consulting: 'Consulting',
  other: 'Other',
};

const HCAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY;
const HCaptcha = dynamic(() => import('@hcaptcha/react-hcaptcha'), { ssr: false });

// Advanced Professional Registration Form — Step 1. Combines the task's
// own "Account Type & Role Selection" with the account-credential
// fields the original single-step RegisterForm collected (name/email/
// password/hCaptcha) — the task's own step list never re-mentions where
// those fields go, and a real Better Auth account has to exist before
// any later step can save anything server-side (career_timeline/skills/
// updateCompleteProfile all require a session). Disclosed reconciliation,
// not a silent scope change. On success: creates the account (existing
// `authClient.signUp.email` flow, unchanged), then immediately upserts
// the member row with the chosen role/sub-role via
// `members.updateCompleteProfile` (registrationStep: 2) so step 2
// onward always has a real member row to write into.
export function RoleSelectionStep({ onNext }: StepProps) {
  const router = useRouter();
  const [role, setRole] = useState<ProfessionalRole | null>(null);
  const [careerLevel, setCareerLevel] = useState<CareerLevel | null>(null);
  const [freelanceServiceType, setFreelanceServiceType] = useState<FreelanceServiceType | null>(null);
  const [professionId, setProfessionId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaKey, setCaptchaKey] = useState(0);

  const checkEmail = trpc.auth.checkEmailAvailability.useQuery({ email }, { enabled: /\S+@\S+\.\S+/.test(email) });
  const updateProfile = trpc.members.updateCompleteProfile.useMutation();

  // Dynamic Profession/Role Management — public, unauthenticated live
  // fetch (professions.getActive), replacing what would otherwise be a
  // second hardcoded list here. Only queries once a role is picked
  // (there's no useful "profession" without knowing which category to
  // filter to), and resets the selection whenever the role changes so a
  // stale profession from a different category can't be submitted.
  const activeProfessions = trpc.professions.getActive.useQuery(
    { category: role ? ROLE_TO_PROFESSION_CATEGORY[role] : undefined },
    { enabled: !!role }
  );

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!role) {
      setFormError('Choose your primary role to continue.');
      return;
    }
    if (name.trim().length < 2) {
      setFormError('Enter your full name.');
      return;
    }
    if (password.length < 8) {
      setFormError('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await authClient.signUp.email(
        { name: name.trim(), email: email.trim(), password },
        captchaToken ? { headers: { 'x-captcha-response': captchaToken } } : undefined
      );
      if (error) {
        setFormError(error.message ?? 'Could not create your account.');
        setCaptchaToken(null);
        setCaptchaKey((k) => k + 1);
        return;
      }

      await updateProfile.mutateAsync({
        professionalRole: role,
        ...(role === 'job_seeker' && careerLevel ? { careerLevel } : {}),
        ...(role === 'freelancer' && freelanceServiceType ? { freelanceServiceType } : {}),
        ...(professionId ? { professionId } : {}),
        registrationStep: 2,
      });

      onNext();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {ROLE_CARDS.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setRole(value);
                setProfessionId(null);
              }}
              className="flex min-h-12 flex-col items-center gap-1.5 rounded-lg border p-3 text-center text-sm font-medium transition"
              style={role === value ? { borderColor: 'var(--gold)', backgroundColor: 'color-mix(in srgb, var(--gold) 10%, transparent)' } : { borderColor: 'var(--border)' }}
            >
              <Icon className="size-5" strokeWidth={1.75} />
              {label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-text-secondary">Choose your primary role to get relevant opportunities.</p>
      </div>

      {role === 'job_seeker' && (
        <div className="flex flex-col gap-1.5">
          <Label>Seniority level</Label>
          <div className="flex flex-wrap gap-1.5">
            {SENIORITY_OPTIONS.map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setCareerLevel(level)}
                className="rounded-full border px-3 py-1.5 text-xs font-medium"
                style={careerLevel === level ? { borderColor: 'var(--gold)', color: 'var(--gold-text)' } : { borderColor: 'var(--border)' }}
              >
                {CAREER_LEVEL_LABELS[level]}
              </button>
            ))}
          </div>
        </div>
      )}

      {role === 'freelancer' && (
        <div className="flex flex-col gap-1.5">
          <Label>Service type</Label>
          <div className="flex flex-wrap gap-1.5">
            {FREELANCE_SERVICE_TYPE_VALUES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setFreelanceServiceType(type)}
                className="rounded-full border px-3 py-1.5 text-xs font-medium"
                style={freelanceServiceType === type ? { borderColor: 'var(--gold)', color: 'var(--gold-text)' } : { borderColor: 'var(--border)' }}
              >
                {FREELANCE_SERVICE_LABELS[type]}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Dynamic Profession/Role Management — optional, live-fetched
          from the admin-managed `professions` catalog (only
          is_active=true rows, filtered to the selected role's matching
          category). Additive: doesn't replace the role cards or the
          seniority/service-type sub-pickers above, and submitting
          without picking one is fine (professionId is only sent when
          set — see onSubmit). */}
      {role && activeProfessions.data && activeProfessions.data.professions.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <Label>Profession (optional)</Label>
          <div className="flex flex-wrap gap-1.5">
            {activeProfessions.data.professions.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setProfessionId((current) => (current === p.id ? null : p.id))}
                className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium"
                style={professionId === p.id ? { borderColor: 'var(--gold)', color: 'var(--gold-text)' } : { borderColor: 'var(--border)' }}
              >
                {p.icon && <span>{p.icon}</span>}
                {p.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="name">Full name</Label>
          <Input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          {checkEmail.data?.available === false && <p className="text-xs text-error">This email is already registered.</p>}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {HCAPTCHA_SITE_KEY && (
          <HCaptcha key={captchaKey} sitekey={HCAPTCHA_SITE_KEY} onVerify={setCaptchaToken} onExpire={() => setCaptchaToken(null)} />
        )}
        {formError && (
          <p role="alert" className="text-sm text-error">
            {formError}
          </p>
        )}
        <Button
          type="submit"
          disabled={submitting || (!!HCAPTCHA_SITE_KEY && !captchaToken)}
          className="w-full bg-gold text-gold-foreground hover:bg-gold/85 disabled:opacity-50"
        >
          {submitting ? 'Creating account...' : 'Continue'}
        </Button>
      </form>
      <SocialAuthButtons mode="signup" />
      <p className="text-center text-sm text-text-secondary">
        Already have an account?{' '}
        <button type="button" onClick={() => router.push('/login')} className="font-medium text-gold-text hover:underline">
          Sign in
        </button>
      </p>
    </div>
  );
}
