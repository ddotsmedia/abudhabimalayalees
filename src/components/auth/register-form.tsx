'use client';

import { recallMember } from '@/lib/member-number';
import { RETRY_ON_RESTART } from '@/lib/retry-on-restart';
import { useState, type FormEvent, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { TRPCClientError } from '@trpc/client';
import { Briefcase, GraduationCap, Home, PartyPopper, Store } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { trpc } from '@/lib/trpc/client';
import { MemberNumberCard } from '@/components/profile/membership-number';
import { v2FontVars } from '@/components/v2/fonts';
import { HOME_MAX } from '@/lib/home';
import { UAE_AREA_VALUES } from '@/server/db/schema/enums';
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
type Errors = Partial<Record<'name' | 'mobile' | 'email' | 'password' | 'area' | 'country' | 'state' | 'place' | 'type' | 'profession' | 'consent' | 'form', ReactNode>>;

// Single-page registration (replaces the 6-step wizard). Account creation is unchanged:
const Title = ({ children }: { children: React.ReactNode }) => <h1 className="v2-head text-2xl font-extrabold">{children}</h1>;

// authClient.signUp.email (name/email/password + hCaptcha), then members.registerSimple saves the profile.
export function RegisterForm({ whatsappUrl }: { whatsappUrl: string | null }) {
  const { data: session, isPending } = authClient.useSession();
  const signedIn = !!session?.user;
  const profile = trpc.members.getOwnProfile.useQuery(undefined, { enabled: signedIn });
  const register = trpc.members.registerSimple.useMutation(RETRY_ON_RESTART);
  const checkMobile = trpc.members.mobileTaken.useMutation();

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [area, setArea] = useState('');
  const [country, setCountry] = useState('');
  const [homeState, setHomeState] = useState('');
  const [place, setPlace] = useState('');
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
    card: `${v2FontVars} v2-card w-full max-w-xl p-6 sm:p-8 text-v2-ink`,
    sub: 'text-v2-muted',
    input: `min-h-11 w-full rounded-[10px] border px-3 text-[15px] outline-none border-[#cbd3e3] bg-white text-v2-ink focus:border-v2-brand`,
    label: 'text-sm font-medium',
    err: 'text-sm text-[#b4421c]',
    btn: `inline-flex min-h-11 w-full items-center justify-center rounded-[10px] px-5 text-sm font-semibold disabled:opacity-50 bg-v2-brand text-white hover:bg-v2-brand-hover`,
    link: 'font-medium text-v2-brand underline',
  };

  const joinUrl = register.data?.groupUrl ?? whatsappUrl;
  if (isPending) return null;
  if (done) {
    return (
      <div className={`${cls.card} flex flex-col items-center gap-4 text-center`}>
        <PartyPopper className="size-10" aria-hidden="true" />
        <Title>Welcome to Abudhabi Malayalees!</Title>
        <p className={cls.sub}>Your registration is complete.</p>
        {register.data?.memberNo ? (
          <MemberNumberCard memberNo={register.data.memberNo} />
        ) : (
          <p className={cls.sub}>This mobile number already belongs to a member with another name or account. <Link href="/profile" className={cls.link}>Add your membership number in your profile</Link>.</p>
        )}
        <div className="flex w-full flex-col gap-2 sm:max-w-xs">
          {joinUrl && <a href={joinUrl} target="_blank" rel="noopener noreferrer" className={cls.btn}>Join our WhatsApp group</a>}
          <Link href="/jobs" className={`${cls.btn} ${joinUrl ? '!bg-transparent border border-current !text-inherit' : ''}`}>Browse jobs</Link>
          {register.data?.memberNo && <Link href="/adm-llh-privilege-card#register" className={`${cls.btn} !bg-transparent border border-current !text-inherit`}>Apply for the LLH privilege card</Link>}
          <Link href="/dashboard" className={`${cls.btn} !bg-transparent border border-current !text-inherit`}>Go to my page</Link>
        </div>
      </div>
    );
  }
  if (signedIn && profile.data && profile.data.registrationStep >= 6) {
    return (
      <div className={cls.card}>
        <Title>You&apos;re already registered</Title>
        <p className={`mt-1 ${cls.sub}`}>Your profile is already set up.</p>
        <Link href="/dashboard" className={`mt-4 inline-block ${cls.link}`}>Go to my page</Link>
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
    if (country.trim().length < 2) er.country = 'Enter your home country.';
    if (homeState.trim().length < 2) er.state = 'Enter your home state.';
    if (place.trim().length < 2) er.place = 'Enter your home town or village.';
    if (!type) er.type = 'Choose one option.';
    if (type === 'professional' && !profession.trim()) er.profession = 'Enter your profession.';
    if (!consent) er.consent = 'Please agree to continue.';
    setErrors(er);
    if (Object.keys(er).length) return;

    const mobileTaken = <>This mobile number is already registered. <Link href="/login" className={cls.link}>Log in instead</Link>.</>;
    setSubmitting(true);
    try {
      if ((await checkMobile.mutateAsync({ mobile })).taken) {
        setErrors({ mobile: mobileTaken });
        return;
      }
      if (!signedIn && HCAPTCHA_SITE_KEY && !captchaToken) {
        setErrors({ form: 'Please tick the "I am human" box above.' });
        return;
      }
      if (!signedIn) {
        const { error } = await authClient.signUp.email({ name: name.trim(), email: email.trim(), password }, captchaToken ? { headers: { 'x-captcha-response': captchaToken } } : undefined);
        if (error) {
          setCaptchaToken(null);
          setCaptchaKey((k) => k + 1);
          if (/exist|already/i.test(`${error.code ?? ''} ${error.message ?? ''}`)) setErrors({ email: <>This email is already registered. <Link href="/login" className={cls.link}>Log in instead</Link>.</> });
          else setErrors({ form: error.message ?? 'Could not create your account. Please try again.' });
          return;
        }
      }
      await register.mutateAsync({ name: name.trim(), mobile, uaeArea: area as (typeof UAE_AREA_VALUES)[number], homeCountry: country.trim(), homeState: homeState.trim(), homePlace: place.trim(), memberType: type as MemberType, profession: profession.trim() || undefined, businessName: businessName.trim() || undefined, consent: true, editKey: recallMember()?.editToken });
      setDone(true);
    } catch (err) {
      if (err instanceof TRPCClientError && err.data?.code === 'CONFLICT') setErrors({ mobile: mobileTaken });
      else setErrors({ form: err instanceof Error ? err.message : 'Something went wrong. Please try again.' });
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
      <Title>Join the community</Title>
      <p className={`mt-1 ${cls.sub}`}>It takes a minute. Every Malayalee in Abu Dhabi is welcome.</p>
      <form onSubmit={onSubmit} noValidate className="mt-6 flex flex-col gap-4">
        {field('reg-name', 'Full name', errors.name, <input {...aria('reg-name', errors.name)} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={cls.input} />)}
        {field('reg-mobile', 'Mobile number', errors.mobile, <input {...aria('reg-mobile', errors.mobile)} type="tel" inputMode="tel" autoComplete="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="050 123 4567" className={cls.input} />, 'UAE mobile, e.g. 0501234567 or +971501234567')}
        {!signedIn && field('reg-email', 'Email', errors.email, <input {...aria('reg-email', errors.email)} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={cls.input} />)}
        {field('reg-area', 'Location in Abu Dhabi', errors.area,
          <select {...aria('reg-area', errors.area)} value={area} onChange={(e) => setArea(e.target.value)} className={cls.input}><option value="">Select area</option>{UAE_AREA_VALUES.map((a) => <option key={a} value={a}>{a}</option>)}</select>)}
        {field('reg-country', 'Home country', errors.country, <input {...aria('reg-country', errors.country)} autoComplete="off" maxLength={HOME_MAX.country} value={country} onChange={(e) => setCountry(e.target.value)} className={cls.input} />, 'Type the country shown on your passport.')}
        {field('reg-state', 'Home state', errors.state, <input {...aria('reg-state', errors.state)} autoComplete="off" maxLength={HOME_MAX.state} value={homeState} onChange={(e) => setHomeState(e.target.value)} className={cls.input} />)}
        {field('reg-place', 'Home town or village', errors.place, <input {...aria('reg-place', errors.place)} autoComplete="off" maxLength={HOME_MAX.place} value={place} onChange={(e) => setPlace(e.target.value)} className={cls.input} />)}

        <fieldset className="flex flex-col gap-2" aria-describedby={errors.type ? 'reg-type-err' : undefined}>
          <legend className={cls.label}>I am a</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TYPES.map(({ value, label, Icon }) => {
              const on = type === value;
              return (
                <label key={value} className={`relative flex min-h-11 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 p-3 text-center text-sm font-medium focus-within:ring-2 ${on ? 'border-v2-brand bg-[#eef3ff]' : 'border-v2-line bg-white'}`}>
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
        <button type="submit" disabled={submitting} className={cls.btn}>{submitting ? 'Creating your account…' : 'Join the community'}</button>
      </form>
      {!signedIn && <p className={`mt-4 text-center text-sm ${cls.sub}`}>Already have an account? <Link href="/login" className={cls.link}>Log in</Link></p>}
    </div>
  );
}
