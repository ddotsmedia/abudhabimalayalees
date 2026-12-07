'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { BUSINESS_CATEGORY_VALUES, UAE_AREA_VALUES } from '@/server/db/schema/enums';
import { normalizeUaeMobile, MOBILE_ERROR } from '@/lib/uae-phone';

const HCAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY;
const HCaptcha = dynamic(() => import('@hcaptcha/react-hcaptcha'), { ssr: false });

const CATEGORY_LABELS: Record<(typeof BUSINESS_CATEGORY_VALUES)[number], string> = {
  restaurant: 'Restaurant & cafe',
  grocery: 'Grocery & supermarket',
  medical: 'Healthcare & medical',
  travel: 'Travel & tourism',
  catering: 'Catering',
  typing: 'Typing & document services',
  salon: 'Salon & beauty',
  retail: 'Retail',
  services: 'Services',
  education: 'Education & training',
  realestate: 'Real estate',
  automotive: 'Automotive',
  finance: 'Finance & insurance',
  other: 'Other',
};

type Errors = Partial<Record<'name' | 'category' | 'area' | 'address' | 'phone' | 'whatsapp' | 'email' | 'website' | 'description' | 'consent' | 'form', ReactNode>>;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const input = 'min-h-11 w-full rounded-lg border border-border bg-background px-3 py-2 text-base';
const errCls = 'text-sm text-red-600';

// Business registration: signed-in members submit a business for admin review. Creates a draft with
// verification "pending" via businesses.registerBusiness; it appears in the directory once an admin approves it.
export default function BusinessRegisterSimpleForm() {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [description, setDescription] = useState('');
  const [consent, setConsent] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaKey, setCaptchaKey] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState(false);
  const register = trpc.businesses.registerBusiness.useMutation();

  const validate = () => {
    const e: Errors = {};
    if (!name.trim()) e.name = 'Enter your business name.';
    if (!category) e.category = 'Choose a category.';
    if (!area) e.area = 'Choose the area.';
    if (!address.trim()) e.address = 'Enter the street address.';
    if (!phone.trim()) e.phone = 'Enter a phone number.';
    else if (!normalizeUaeMobile(phone) && !/^\+?971\d{8,9}$/.test(phone.replace(/[\s-]/g, ''))) e.phone = MOBILE_ERROR;
    if (whatsapp.trim() && !normalizeUaeMobile(whatsapp)) e.whatsapp = MOBILE_ERROR;
    if (email.trim() && !EMAIL_RE.test(email.trim())) e.email = 'Enter a valid email address.';
    if (website.trim() && !/^https?:\/\/\S+$/i.test(website.trim())) e.website = 'Website must start with http:// or https://';
    if (description.trim() && description.trim().length < 10) e.description = 'Description must be at least 10 characters.';
    if (!consent) e.consent = 'Please accept the Privacy Policy to continue.';
    return e;
  };

  const toNap = (v: string) => {
    const n = normalizeUaeMobile(v);
    if (n) return n;
    const d = v.replace(/[\s-]/g, '');
    return d.startsWith('+') ? d : `+${d}`;
  };

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    if (HCAPTCHA_SITE_KEY && !captchaToken) { setErrors({ form: 'Please complete the captcha below.' }); return; }
    try {
      await register.mutateAsync({
        name: name.trim(),
        category: category as (typeof BUSINESS_CATEGORY_VALUES)[number],
        area,
        address: address.trim(),
        phone: toNap(phone),
        whatsapp: whatsapp.trim() ? toNap(whatsapp) : undefined,
        email: email.trim() || undefined,
        website: website.trim() || undefined,
        description: description.trim() || undefined,
        captchaToken: captchaToken ?? undefined,
      });
      setDone(true);
    } catch (err) {
      setCaptchaToken(null);
      setCaptchaKey((k) => k + 1);
      setErrors({ form: err instanceof Error ? err.message : 'Could not submit your business. Please try again.' });
    }
  };

  if (done) {
    return (
      <div className="rounded-xl border border-border p-6 text-center" role="status">
        <h2 className="text-xl font-semibold">Thank you — your business was submitted</h2>
        <p className="mt-2 text-text-secondary">Our team will review it shortly. It appears in the directory once approved.</p>
        <Link href="/business-directory" className="mt-4 inline-flex min-h-11 items-center underline">Back to the directory</Link>
      </div>
    );
  }

  const field = (id: string, label: string, error: ReactNode, control: ReactNode, hint?: string) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      {control}
      {hint && !error && <p className="text-xs text-text-secondary">{hint}</p>}
      {error && <p id={`${id}-err`} role="alert" className={errCls}>{error}</p>}
    </div>
  );
  const aria = (id: string, error: ReactNode) => ({ id, 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-err` : undefined });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 rounded-xl border border-border p-4 sm:p-6">
      {field('br-name', 'Business name', errors.name, <input {...aria('br-name', errors.name)} autoComplete="organization" maxLength={200} value={name} onChange={(e) => setName(e.target.value)} className={input} />)}
      {field('br-category', 'Category', errors.category,
        <select {...aria('br-category', errors.category)} value={category} onChange={(e) => setCategory(e.target.value)} className={input}>
          <option value="">Select a category</option>
          {BUSINESS_CATEGORY_VALUES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
        </select>)}
      {field('br-area', 'Area', errors.area,
        <select {...aria('br-area', errors.area)} value={area} onChange={(e) => setArea(e.target.value)} className={input}>
          <option value="">Select an area</option>
          {UAE_AREA_VALUES.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>)}
      {field('br-address', 'Street address', errors.address, <input {...aria('br-address', errors.address)} autoComplete="street-address" maxLength={500} value={address} onChange={(e) => setAddress(e.target.value)} className={input} />)}
      {field('br-phone', 'Business phone', errors.phone, <input {...aria('br-phone', errors.phone)} type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="050 123 4567" className={input} />, 'UAE number, e.g. 0501234567 or +971501234567')}
      {field('br-whatsapp', 'WhatsApp number (optional)', errors.whatsapp, <input {...aria('br-whatsapp', errors.whatsapp)} type="tel" inputMode="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className={input} />)}
      {field('br-email', 'Business email (optional)', errors.email, <input {...aria('br-email', errors.email)} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />)}
      {field('br-website', 'Website (optional)', errors.website, <input {...aria('br-website', errors.website)} type="url" inputMode="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://" className={input} />)}
      {field('br-description', 'Description (optional)', errors.description, <textarea {...aria('br-description', errors.description)} rows={4} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} className={input} />)}

      <div className="flex flex-col gap-1.5">
        <label className="flex min-h-11 items-start gap-3 text-sm">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} aria-invalid={!!errors.consent} aria-describedby={errors.consent ? 'br-consent-err' : undefined} className="mt-0.5 size-5 shrink-0" />
          <span>I agree to the <Link href="/privacy" target="_blank" className="underline">Privacy Policy</Link> and to these details being published in the business directory after review.</span>
        </label>
        {errors.consent && <p id="br-consent-err" role="alert" className={errCls}>{errors.consent}</p>}
      </div>

      {HCAPTCHA_SITE_KEY && <HCaptcha key={captchaKey} sitekey={HCAPTCHA_SITE_KEY} onVerify={setCaptchaToken} onExpire={() => setCaptchaToken(null)} />}
      {errors.form && <p role="alert" className={errCls}>{errors.form}</p>}
      <button type="submit" disabled={register.isPending} className="min-h-11 rounded-lg bg-foreground px-4 py-2 font-medium text-background disabled:opacity-60">{register.isPending ? 'Submitting…' : 'Submit for review'}</button>
    </form>
  );
}
