'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Briefcase, GraduationCap, Home, PartyPopper, Store } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { trpc } from '@/lib/trpc/client';
import { useUiVersion } from '@/components/v2/ui-version-context';
import { v2FontVars } from '@/components/v2/fonts';
import { UAE_AREA_VALUES, KERALA_DISTRICT_VALUES } from '@/server/db/schema/enums';
import { normalizeUaeMobile, MOBILE_ERROR } from '@/lib/uae-phone';

const HCAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY;
const HCaptcha = dynamic(() => import('@hcaptcha/react-hcaptcha'), { ssr: false });

type MemberType = 'professional' | 'business_owner' | 'housewife' | 'student';
const TYPES: { value: MemberType; label: string; Icon: typeof Briefcase }[] = [
  { value: 'professional', label: 'Professional', Icon: Briefcase },
  { value: 'business_owner', label: 'Business owner', Icon: Store },
  { value: 'housewife', label: 'Housewife', Icon: Home },
  { value: 'student', label: 'Student', Icon: GraduationCap },
];
type Errors = Partial<Record<'name' | 'mobile' | 'email' | 'password' | 'area' | 'district' | 'type' | 'profession' | 'consent' | 'form', ReactNode>>;

// Single-page registration (replaces the 6-step wizard). Account creation is unchanged:
// authClient.signUp.email (name/email/password + hCaptcha), then members.registerSimple saves the profile.
export function RegisterForm({ whatsappUrl }: { whatsappUrl: string | null }) {
  const v2 = useUiVersion() === 'v2';
  const { data: session, isPending } = authClient.useSession();
  const signedIn = !!session?.user;
  const profile = trpc.members.getOwnProfile.useQuery(undefined, { enabled: signedIn });
  const utils = trpc.useUtils();
  const register = trpc.members.registerSimple.useMutation();

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [area, setArea] = useState('');
  const [district, setDistrict] = useState('');
  const [type, setType] = useState<MemberType | null>(null);
  const [profession, setProfession] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaKey, setCaptchaKey] = useState(0);

  const cls = {
    card: v2 ? `${v2FontVars} v2-card w-full max-w-xl p-6 sm:p-8 text-v2-ink` : 'w-full max-w-xl rounded-lg bg-card p-6 text-foreground shadow-sm ring-1 ring-border sm:p-8',
    h1: v2 ? 'v2-head text-2xl font-extrabold' : 'font-heading text-xl font-medium',
    sub: v2 ? 'text-v2-muted' : 'text-text-secondary',
    input: `min-h-11 w-full rounded-[10px] border px-3 text-[15px] outline-none ${v2 ? 'border-[#cbd3e3] bg-white text-v2-ink focus:border-v2-brand' : 'border-input bg-background focus:border-ring'}`,
    label: 'text-sm font-medium',
    err: v2 ? 'text-sm text-[#b4421c]' : 'text-sm text-error',
    btn: `inline-flex min-h-11 w-full items-center justify-center rounded-[10px] px-5 text-sm font-semibold disabled:opacity-50 ${v2 ? 'bg-v2-brand text-white hover:bg-v2-brand-hover' : 'bg-gold text-gold-foreground hover:bg-gold/85'}`,
    link: v2 ? 'font-medium text-v2-brand underline' : 'font-medium text-gold-text underline',
  };

  if (isPending) return null;
  if (done) {
    return (
      <div className={`${cls.card} flex flex-col items-center gap-4 text-center`}>
        <PartyPopper className="size-10" aria-hidden="true" />
        <h1 className={cls.h1}>Welcome to Abu Dhabi Malayalees!</h1>
        <p className={cls.sub}>Your registration is complete.</p>
        <div className="flex w-full flex-col gap-2 sm:max-w-xs">
          {whatsappUrl && <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={cls.btn}>Join our WhatsApp group</a>}
          <Link href="/jobs" className={`${cls.btn} ${whatsappUrl ? '!bg-transparent border border-current !text-inherit' : ''}`}>Browse jobs</Link>
          <Link href="/dashboard" className={`${cls.btn} !bg-transparent border border-current !text-inherit`}>Go to your dashboard</Link>
        </div>
      </div>
    );
  }
  if (signedIn && profile.data && profile.data.registrationStep >= 6) {
    return (
      <div className={cls.card}>
        <h1 className={cls.h1}>You&apos;re already registered</h1>
        <p className={`mt-1 ${cls.sub}`}>Your profile is already set up.</p>
        <Link href="/dashboard" className={`mt-4 inline-block ${cls.link}`}>Go to your dashboard</Link>
      </div>
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const er: Errors = {};
    if (name.trim().length < 2) er.name = 'Enter your full name.';
    const phone = normalizeUaeMobile(mobile);
    if (!phone) er.mobile = MOBILE_ERROR;
    if (!signedIn) {
      if (!/^\S+@\S+\.\S+$/.test(email.trim())) er.email = 'Enter a valid email address, e.g. name@example.com.';
      if (password.length < 8) er.password = 'Password must be at least 8 characters.';
    }
    if (!area) er.area = 'Select your location in Abu Dhabi.';
    if (!district) er.district = 'Select your district in Kerala.';
    if (!type) er.type = 'Choose one option.';
    if (type === 'professional' && !profession.trim()) er.profession = 'Enter your profession.';
    if (!consent) er.consent = 'Please agree to continue.';
    setErrors(er);
    if (Object.keys(er).length) return;

    setSubmitting(true);
    try {
      if (!signedIn) {
        const avail = await utils.auth.checkEmailAvailability.fetch({ email: email.trim() });
        if (!avail.available) {
          setErrors({ email: <>This email is already registered. <Link href="/login" className={cls.link}>Log in instead</Link>.</> });
          return;
        }
        const { error } = await authClient.signUp.email({ name: name.trim(), email: email.trim(), password }, captchaToken ? { headers: { 'x-captcha-response': captchaToken } } : undefined);
        if (error) {
          setCaptchaToken(null);
          setCaptchaKey((k) => k + 1);
          if (/exist|already/i.test(`${error.code ?? ''} ${error.message ?? ''}`)) setErrors({ email: <>This email is already registered. <Link href="/login" className={cls.link}>Log in instead</Link>.</> });
          else setErrors({ form: error.message ?? 'Could not create your account. Please try again.' });
          return;
        }
      }
      await register.mutateAsync({ name: name.trim(), mobile, uaeArea: area as (typeof UAE_AREA_VALUES)[number], keralaDistrict: district as (typeof KERALA_DISTRICT_VALUES)[number], memberType: type as MemberType, profession: profession.trim() || undefined, businessName: businessName.trim() || undefined, consent: true });
      setDone(true);
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Something went wrong. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  }

  const field = (id: string, label: string, error: ReactNode, control: ReactNode, hint?: string) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={cls.label}>{label}</label>
      {control}
      {hint && !error && <p className={`text-xs ${cls.sub}`}>{hint}</p>}
      {error && <p id={`${id}-err`} role="alert" className={cls.err}>{error}</p>}
    </div>
  );
  const aria = (id: string, error: ReactNode) => ({ id, 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-err` : undefined });

  return (
    <div className={cls.card}>
      <h1 className={cls.h1}>Join the community</h1>
      <p className={`mt-1 ${cls.sub}`}>It takes a minute. Every Malayalee in Abu Dhabi is welcome.</p>
      <form onSubmit={onSubmit} noValidate className="mt-6 flex flex-col gap-4">
        {field('reg-name', 'Full name', errors.name, <input {...aria('reg-name', errors.name)} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={cls.input} />)}
        {field('reg-mobile', 'Mobile number', errors.mobile, <input {...aria('reg-mobile', errors.mobile)} type="tel" inputMode="tel" autoComplete="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="050 123 4567" className={cls.input} />, 'UAE mobile, e.g. 0501234567 or +971501234567')}
        {!signedIn && field('reg-email', 'Email', errors.email, <input {...aria('reg-email', errors.email)} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={cls.input} />)}
        {field('reg-area', 'Location in Abu Dhabi', errors.area,
          <select {...aria('reg-area', errors.area)} value={area} onChange={(e) => setArea(e.target.value)} className={cls.input}><option value="">Select area</option>{UAE_AREA_VALUES.map((a) => <option key={a} value={a}>{a}</option>)}</select>)}
        {field('reg-district', 'Location in Kerala', errors.district,
          <select {...aria('reg-district', errors.district)} value={district} onChange={(e) => setDistrict(e.target.value)} className={cls.input}><option value="">Select district</option>{KERALA_DISTRICT_VALUES.map((d) => <option key={d} value={d}>{d}</option>)}</select>)}

        <fieldset className="flex flex-col gap-2" aria-describedby={errors.type ? 'reg-type-err' : undefined}>
          <legend className={cls.label}>I am a</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TYPES.map(({ value, label, Icon }) => {
              const on = type === value;
              return (
                <label key={value} className={`relative flex min-h-11 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 p-3 text-center text-sm font-medium focus-within:ring-2 ${on ? (v2 ? 'border-v2-brand bg-[#eef3ff]' : 'border-gold bg-muted') : (v2 ? 'border-v2-line bg-white' : 'border-border')}`}>
                  <input type="radio" name="memberType" value={value} checked={on} onChange={() => setType(value)} className="absolute inset-0 cursor-pointer opacity-0" />
                  <Icon className="size-5" aria-hidden="true" />{label}
                </label>
              );
            })}
          </div>
          {errors.type && <p id="reg-type-err" role="alert" className={cls.err}>{errors.type}</p>}
        </fieldset>
        {type === 'professional' && field('reg-profession', 'Profession', errors.profession, <input {...aria('reg-profession', errors.profession)} value={profession} onChange={(e) => setProfession(e.target.value)} placeholder="e.g. Accountant, Nurse, Engineer" className={cls.input} />)}
        {type === 'business_owner' && field('reg-business', 'Business name (optional)', undefined, <input id="reg-business" value={businessName} onChange={(e) => setBusinessName(e.target.value)} className={cls.input} />)}

        {!signedIn && field('reg-password', 'Password', errors.password, <input {...aria('reg-password', errors.password)} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={cls.input} />, 'At least 8 characters')}
        {!signedIn && HCAPTCHA_SITE_KEY && <HCaptcha key={captchaKey} sitekey={HCAPTCHA_SITE_KEY} onVerify={setCaptchaToken} onExpire={() => setCaptchaToken(null)} />}

        <div className="flex flex-col gap-1.5">
          <label className="flex min-h-11 items-start gap-3 text-sm">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} aria-invalid={!!errors.consent} aria-describedby={errors.consent ? 'reg-consent-err' : undefined} className="mt-0.5 size-5 shrink-0" />
            <span>I agree to the <Link href="/privacy" target="_blank" className={cls.link}>Privacy Policy</Link> and to my details being used to run my community membership.</span>
          </label>
          {errors.consent && <p id="reg-consent-err" role="alert" className={cls.err}>{errors.consent}</p>}
        </div>

        {errors.form && <p role="alert" className={cls.err}>{errors.form}</p>}
        <button type="submit" disabled={submitting || (!signedIn && !!HCAPTCHA_SITE_KEY && !captchaToken)} className={cls.btn}>{submitting ? 'Creating your account…' : 'Join the community'}</button>
      </form>
      {!signedIn && <p className={`mt-4 text-center text-sm ${cls.sub}`}>Already have an account? <Link href="/login" className={cls.link}>Log in</Link></p>}
    </div>
  );
}
