'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { BUSINESS_CATEGORY_VALUES, BUSINESS_TYPE_VALUES, UAE_AREA_VALUES } from '@/server/db/schema/enums';
import { normalizeUaeMobile, MOBILE_ERROR } from '@/lib/uae-phone';
import { MAX_GALLERY_PHOTOS, photoFile } from '@/lib/photo-file';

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

const TYPE_LABELS: Record<(typeof BUSINESS_TYPE_VALUES)[number], string> = {
  sole_proprietor: 'Sole proprietor', llc: 'LLC', retail: 'Retail shop', manufacturing: 'Manufacturing',
  partnership: 'Partnership', online: 'Online business', startup: 'Startup', other: 'Other',
};

const DRAFT_KEY = 'adm-business-draft';
const LOGO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
const LOGO_MAX = 2 * 1024 * 1024;
const toBase64 = (f: File) => new Promise<string>((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
  r.onerror = () => reject(r.error);
  r.readAsDataURL(f);
});

type Errors = Partial<Record<'secondPhone' | 'logo' | 'name' | 'category' | 'area' | 'address' | 'phone' | 'whatsapp' | 'email' | 'website' | 'description' | 'consent' | 'form', ReactNode>>;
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
  const [businessType, setBusinessType] = useState('');
  const [secondPhone, setSecondPhone] = useState('');
  const [sameNumber, setSameNumber] = useState(true);
  const [logo, setLogo] = useState<File | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const [cover, setCover] = useState<File | null>(null);
  const [photos, setPhotos] = useState<File[]>([]);
  const [photosFailed, setPhotosFailed] = useState(false);
  const [checkName, setCheckName] = useState('');
  const [restored, setRestored] = useState(false);
  const register = trpc.businesses.registerBusiness.useMutation();
  const uploadLogo = trpc.businesses.uploadLogo.useMutation();
  const uploadCover = trpc.profile.uploadCoverImage.useMutation();
  const addPhoto = trpc.businesses.addPhoto.useMutation();
  const utils = trpc.useUtils();
  const nameCheck = trpc.businesses.checkNameAvailability.useQuery({ name: checkName }, { enabled: checkName.length > 1 });

  // Typed details stay on this device until the business is submitted.
  // Reading device storage has to happen after the page loads in the browser.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null') as Record<string, string> | null;
      if (d) {
        setName(d.name ?? ''); setCategory(d.category ?? ''); setBusinessType(d.businessType ?? ''); setArea(d.area ?? '');
        setAddress(d.address ?? ''); setPhone(d.phone ?? ''); setSecondPhone(d.secondPhone ?? ''); setWhatsapp(d.whatsapp ?? '');
        setEmail(d.email ?? ''); setWebsite(d.website ?? ''); setDescription(d.description ?? '');
      }
    } catch { /* storage unavailable */ }
    setRestored(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!restored || done) return;
    const d = { name, category, businessType, area, address, phone, secondPhone, whatsapp, email, website, description };
    try {
      if (Object.values(d).some(Boolean)) localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
      else localStorage.removeItem(DRAFT_KEY);
    } catch { /* storage unavailable */ }
  }, [restored, done, name, category, businessType, area, address, phone, secondPhone, whatsapp, email, website, description]);

  const validate = () => {
    const e: Errors = {};
    if (!name.trim()) e.name = 'Enter your business name.';
    if (!category) e.category = 'Choose a category.';
    if (!area) e.area = 'Choose the area.';
    if (!address.trim()) e.address = 'Enter the street address.';
    if (!phone.trim()) e.phone = 'Enter a phone number.';
    else if (!normalizeUaeMobile(phone) && !/^\+?971\d{8,9}$/.test(phone.replace(/[\s-]/g, ''))) e.phone = MOBILE_ERROR;
    if (secondPhone.trim() && !normalizeUaeMobile(secondPhone) && !/^\+?971\d{8,9}$/.test(secondPhone.replace(/[\s-]/g, ''))) e.secondPhone = MOBILE_ERROR;
    if (sameNumber) { if (phone.trim() && !normalizeUaeMobile(phone)) e.whatsapp = 'WhatsApp needs a mobile number. Untick the box and enter one.'; }
    else if (!whatsapp.trim()) e.whatsapp = 'Enter the WhatsApp number customers should message.';
    else if (!normalizeUaeMobile(whatsapp)) e.whatsapp = MOBILE_ERROR;
    if (logo && (!(LOGO_TYPES as readonly string[]).includes(logo.type) || logo.size > LOGO_MAX)) e.logo = 'Use a JPG, PNG or WebP picture under 2 MB.';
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
      const wa = sameNumber ? phone : whatsapp;
      const created = await register.mutateAsync({
        name: name.trim(),
        category: category as (typeof BUSINESS_CATEGORY_VALUES)[number],
        area,
        address: address.trim(),
        phone: toNap(phone),
        whatsapp: wa.trim() ? toNap(wa) : undefined,
        alternatePhone: secondPhone.trim() ? toNap(secondPhone) : undefined,
        businessType: (businessType || undefined) as (typeof BUSINESS_TYPE_VALUES)[number] | undefined,
        email: email.trim() || undefined,
        website: website.trim() || undefined,
        description: description.trim() || undefined,
        captchaToken: captchaToken ?? undefined,
      });
      // The business is already saved; a logo problem must not lose it.
      if (logo) {
        try {
          await uploadLogo.mutateAsync({ businessId: created.id, logoAltText: `${name.trim()} logo`, file: { filename: logo.name.slice(-200), contentType: logo.type as (typeof LOGO_TYPES)[number], dataBase64: await toBase64(logo) } });
        } catch { setLogoFailed(true); }
      }
      try {
        if (cover) await uploadCover.mutateAsync({ target: 'business', businessId: created.id, file: await photoFile(cover) });
        for (const p of photos.slice(0, MAX_GALLERY_PHOTOS)) await addPhoto.mutateAsync({ businessId: created.id, file: await photoFile(p) });
      } catch { setPhotosFailed(true); }
      try { localStorage.removeItem(DRAFT_KEY); } catch { /* storage unavailable */ }
      void utils.businesses.getMyBusinesses.invalidate();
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
        {logoFailed && <p className="mt-2 text-sm text-red-600">The logo could not be uploaded. You can add it later in Business settings.</p>}
        {photosFailed && <p className="mt-2 text-sm text-red-600">Some photos could not be uploaded. You can add them in Business settings.</p>}
        <div className="mt-4 flex flex-wrap justify-center gap-4">
          <Link href="/business-settings" className="inline-flex min-h-11 items-center underline">Add photos and more details</Link>
          <Link href="/business-directory" className="inline-flex min-h-11 items-center underline">Back to the directory</Link>
        </div>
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
      {field('br-name', 'Business name', errors.name, <input {...aria('br-name', errors.name)} autoComplete="organization" maxLength={200} value={name} onBlur={() => setCheckName(name.trim())} onChange={(e) => setName(e.target.value)} className={input} />)}
      {nameCheck.data && nameCheck.data.status !== 'available' && (
        <p role="status" className="-mt-2 text-sm text-gold-text">A business with {nameCheck.data.status === 'taken' ? 'this name' : 'a similar name'} is already listed. Please check the directory before you add it again.</p>
      )}
      {field('br-category', 'Category', errors.category,
        <select {...aria('br-category', errors.category)} value={category} onChange={(e) => setCategory(e.target.value)} className={input}>
          <option value="">Select a category</option>
          {BUSINESS_CATEGORY_VALUES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
        </select>)}
      {field('br-type', 'Business type (optional)', undefined,
        <select id="br-type" value={businessType} onChange={(e) => setBusinessType(e.target.value)} className={input}>
          <option value="">Select a type</option>
          {BUSINESS_TYPE_VALUES.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
        </select>)}
      {field('br-area', 'Area', errors.area,
        <select {...aria('br-area', errors.area)} value={area} onChange={(e) => setArea(e.target.value)} className={input}>
          <option value="">Select an area</option>
          {UAE_AREA_VALUES.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>)}
      {field('br-address', 'Street address', errors.address, <input {...aria('br-address', errors.address)} autoComplete="street-address" maxLength={500} value={address} onChange={(e) => setAddress(e.target.value)} className={input} />)}
      {field('br-phone', 'Business phone', errors.phone, <input {...aria('br-phone', errors.phone)} type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="050 123 4567" className={input} />, 'UAE number, e.g. 0501234567 or +971501234567')}
      {field('br-second', 'Second phone (optional)', errors.secondPhone, <input {...aria('br-second', errors.secondPhone)} type="tel" inputMode="tel" value={secondPhone} onChange={(e) => setSecondPhone(e.target.value)} className={input} />)}
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input type="checkbox" checked={sameNumber} onChange={(e) => setSameNumber(e.target.checked)} className="size-5" />
        <span>WhatsApp uses the same number</span>
      </label>
      {sameNumber && errors.whatsapp && <p role="alert" className={errCls}>{errors.whatsapp}</p>}
      {!sameNumber && (
        field('br-whatsapp', 'WhatsApp number', errors.whatsapp, <input {...aria('br-whatsapp', errors.whatsapp)} type="tel" inputMode="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className={input} />)
      )}
      {field('br-email', 'Business email (optional)', errors.email, <input {...aria('br-email', errors.email)} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />)}
      {field('br-website', 'Website (optional)', errors.website, <input {...aria('br-website', errors.website)} type="url" inputMode="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://" className={input} />)}
      {field('br-description', 'Description (optional)', errors.description, <textarea {...aria('br-description', errors.description)} rows={4} maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} className={input} />)}

      {field('br-logo', 'Logo (optional)', errors.logo,
        <input {...aria('br-logo', errors.logo)} type="file" accept={LOGO_TYPES.join(',')} onChange={(e) => setLogo(e.target.files?.[0] ?? null)} className={input} />,
        'JPG, PNG or WebP, up to 2 MB.')}

      {field('br-cover', 'Cover photo (optional)', undefined,
        <input id="br-cover" type="file" accept="image/*" onChange={(e) => setCover(e.target.files?.[0] ?? null)} className={input} />,
        'A wide picture of your shop or work, shown at the top of your listing.')}
      {field('br-photos', 'More photos (optional)', undefined,
        <input id="br-photos" type="file" accept="image/*" multiple onChange={(e) => setPhotos(Array.from(e.target.files ?? []))} className={input} />,
        `Up to ${MAX_GALLERY_PHOTOS} photos.`)}

      <div className="flex flex-col gap-1.5">
        <label className="flex min-h-11 items-start gap-3 text-sm">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} aria-invalid={!!errors.consent} aria-describedby={errors.consent ? 'br-consent-err' : undefined} className="mt-0.5 size-5 shrink-0" />
          <span>I agree to the <Link href="/privacy" target="_blank" className="underline">Privacy Policy</Link> and to these details being published in the business directory after review.</span>
        </label>
        {errors.consent && <p id="br-consent-err" role="alert" className={errCls}>{errors.consent}</p>}
      </div>

      {HCAPTCHA_SITE_KEY && <HCaptcha key={captchaKey} sitekey={HCAPTCHA_SITE_KEY} onVerify={setCaptchaToken} onExpire={() => setCaptchaToken(null)} />}
      {errors.form && <p role="alert" className={errCls}>{errors.form}</p>}
      <button type="submit" disabled={register.isPending || uploadLogo.isPending || uploadCover.isPending || addPhoto.isPending} className="min-h-11 rounded-lg bg-foreground px-4 py-2 font-medium text-background disabled:opacity-60">{register.isPending ? 'Submitting…' : 'Submit for review'}</button>
    </form>
  );
}
