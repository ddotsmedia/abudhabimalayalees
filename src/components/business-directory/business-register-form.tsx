'use client';

import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  Award,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Factory,
  Globe,
  Loader2,
  Percent,
  Plus,
  Rocket,
  Sparkles,
  Store,
  Trash2,
  Handshake,
  UploadCloud,
} from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BUSINESS_CATEGORY_VALUES, SUPPLIER_TYPE_VALUES, CERTIFICATE_CATEGORY_VALUES, BUSINESS_TYPE_VALUES } from '@/server/db/schema/enums';
import { Checkbox } from '@/components/ui/checkbox';
import {
  SUPPLIER_TYPE_ICONS,
  SUPPLIER_TYPE_LABELS,
  SUPPLIER_TYPE_DESCRIPTIONS,
} from '@/components/business-directory/supplier-type-badges';
import { CoverImageSection } from '@/components/profile/cover-image-section';
import { BusinessVideoUpload } from '@/components/business-directory/business-video-upload';
import { CERTIFICATE_CATEGORY_STYLES } from '@/components/business-directory/certifications-grid';
import { PlacesAutocompleteInput } from '@/components/ui/places-autocomplete-input';
import { useTranslations } from '@/lib/i18n/context';
import { CATEGORY_LABELS } from '@/components/business-directory/business-card';
import { BUSINESS_TYPE_LABELS, type BusinessType } from '@/lib/business-type';
import { CATEGORIES_REQUIRING_LICENSE_VERIFICATION } from '@/lib/business-category-license-requirement';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png'] as const;
// Advanced Business Registration Form — trade-license uploads only (see
// LicenseUploadSection); LogoUploadSection above keeps the narrower
// `ACCEPTED_TYPES` (its own `uploadLogo` mutation has never accepted
// PDF and this phase has no reason to widen it).
const LICENSE_ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'application/pdf'] as const;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

const BUSINESS_TYPE_ICONS: Record<BusinessType, typeof Briefcase> = {
  sole_proprietor: Briefcase,
  llc: Store,
  retail: Store,
  manufacturing: Factory,
  partnership: Handshake,
  online: Globe,
  startup: Rocket,
  other: Store,
};

// Registration Phase 8.4 task 3 — same "inert until the user provisions
// a real hCaptcha site" posture as register-form.tsx.
const HCAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY;

// SEO Phase 6.1 task 4 — same static-import-into-a-conditionally-shown-
// widget fix as register-form.tsx's own identical `HCaptcha` import.
const HCaptcha = dynamic(() => import('@hcaptcha/react-hcaptcha'), { ssr: false });

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

type MyBusiness = {
  id: string;
  name: string;
  category: string;
  status: string;
  logoUrl: string | null;
  logoAltText: string | null;
  businessHours: string | null;
  supplierTypes: string[];
  coverImageUrl: string | null;
  coverImageAttribution: string | null;
  videoUrl: string | null;
  videoTitle: string | null;
  videoDescription: string | null;
  videoThumbnailUrl: string | null;
  // Business Directory Phase 8.3 -- owner-editable credential fields.
  foundedYear: number | null;
  employeeCount: number | null;
  // Business Directory Phase 9.3 -- owner-editable bulk order fields.
  bulkOrderCapable: boolean;
  bulkOrderMinQuantity: number | null;
  bulkOrderDiscountTiers: { qty: number; discountPercent: number }[];
};

export function BusinessRegisterForm() {
  const { data: myBusinesses, isLoading } = trpc.businesses.getMyBusinesses.useQuery();

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-64 rounded-lg" />
      </div>
    );
  }

  return <BusinessRegisterFields myBusinesses={(myBusinesses as MyBusiness[] | undefined) ?? []} />;
}

function BusinessRegisterFields({ myBusinesses }: { myBusinesses: MyBusiness[] }) {
  const { t } = useTranslations();
  const utils = trpc.useUtils();
  const [showNewForm, setShowNewForm] = useState(myBusinesses.length === 0);
  const registerBusiness = trpc.businesses.registerBusiness.useMutation({
    onSuccess: () => {
      utils.businesses.getMyBusinesses.invalidate();
      setShowNewForm(false);
    },
  });

  const [name, setName] = useState('');
  const [businessType, setBusinessType] = useState<BusinessType | null>(null);
  const [category, setCategory] = useState<(typeof BUSINESS_CATEGORY_VALUES)[number]>('other');
  const [categorySearch, setCategorySearch] = useState('');
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [area, setArea] = useState('');
  // SEO Phase 4.1 task 3 — `registerBusiness` now requires both `area`
  // and `address` for a NEW registration (NAP address completeness —
  // see businesses.ts's own comment on that schema change). This field
  // did not exist on this form at all before this phase; `area` alone
  // was collected. Added here specifically so the new server-side
  // requirement is actually satisfiable end-to-end, not just enforced
  // with no way to fill it in.
  const [address, setAddress] = useState('');
  const [placeLatitude, setPlaceLatitude] = useState<number | null>(null);
  const [placeLongitude, setPlaceLongitude] = useState<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  // Registration Phase 8.4 — same "remount via key bump instead of a ref"
  // reasoning as register-form.tsx, to avoid this repo's eslint-hooks
  // `react-hooks/refs` flagging a ref read inside an async submit
  // handler.
  const [captchaKey, setCaptchaKey] = useState(0);

  // Advanced Business Registration Form -- debounced name -> feeds both
  // the AI category suggestion and the "name available?" hint below,
  // same 300ms debounce this app's own advanced-search-browser.tsx
  // already established for a live-as-you-type query.
  const [debouncedName, setDebouncedName] = useState('');
  useEffect(() => {
    const id = setTimeout(() => setDebouncedName(name.trim()), 300);
    return () => clearTimeout(id);
  }, [name]);

  const categoryCounts = trpc.businesses.getCategoryCounts.useQuery();
  const nameAvailability = trpc.businesses.checkNameAvailability.useQuery({ name: debouncedName }, { enabled: debouncedName.length >= 2 });
  const categorySuggestion = trpc.businesses.suggestCategory.useQuery({ name: debouncedName }, { enabled: debouncedName.length >= 3 && !categoryTouched });

  const popularityRank = new Map((categoryCounts.data ?? []).map((c, i) => [c.category, i]));
  const filteredCategories = BUSINESS_CATEGORY_VALUES.filter((c) => !categorySearch.trim() || (CATEGORY_LABELS[c] ?? c).toLowerCase().includes(categorySearch.trim().toLowerCase())).sort(
    (a, b) => (popularityRank.get(a) ?? 99) - (popularityRank.get(b) ?? 99)
  );

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (name.trim().length < 1) {
      setFormError(t('businessRegister.errors.nameRequired'));
      return;
    }
    // SEO Phase 4.1 task 3 — client-side mirror of registerBusiness's
    // new required area/address fields, same "check before the round
    // trip" pattern as the name check right above.
    if (area.trim().length < 1) {
      setFormError(t('businessRegister.errors.areaRequired'));
      return;
    }
    if (address.trim().length < 1) {
      setFormError(t('businessRegister.errors.addressRequired'));
      return;
    }
    try {
      await registerBusiness.mutateAsync({
        name: name.trim(),
        category,
        businessType: businessType ?? undefined,
        description: description.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        area: area.trim(),
        address: address.trim(),
        latitude: placeLatitude ?? undefined,
        longitude: placeLongitude ?? undefined,
        captchaToken: captchaToken ?? undefined,
      });
      setName('');
      setBusinessType(null);
      setCategoryTouched(false);
      setDescription('');
      setPhone('');
      setEmail('');
      setArea('');
      setAddress('');
      setPlaceLatitude(null);
      setPlaceLongitude(null);
      setCaptchaToken(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t('businessRegister.errors.registerFailed'));
      setCaptchaToken(null);
      setCaptchaKey((k) => k + 1);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {myBusinesses.map((business) => (
        <div key={business.id} className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
          <div>
            <h2 className="font-heading text-lg font-semibold text-foreground">{business.name}</h2>
            <p className="text-sm text-text-secondary">
              {business.status === 'published' ? 'Live in the directory' : 'Pending admin review'}
            </p>
          </div>
          <LogoUploadSection
            businessId={business.id}
            businessName={business.name}
            logoUrl={business.logoUrl}
            logoAltText={business.logoAltText}
          />
          <CoverImageSection
            target={{ type: 'business', businessId: business.id }}
            coverImageUrl={business.coverImageUrl}
            coverImageAttribution={business.coverImageAttribution}
            subjectName={business.name}
            onSaved={() => utils.businesses.getMyBusinesses.invalidate()}
          />
          <VerificationStatusBanner businessId={business.id} />
          <BusinessHoursEditor businessId={business.id} businessHours={business.businessHours} />
          <CredentialDetailsEditor
            businessId={business.id}
            foundedYear={business.foundedYear}
            employeeCount={business.employeeCount}
          />
          <CertificationsEditor businessId={business.id} />
          <BulkOrderEditor
            businessId={business.id}
            bulkOrderCapable={business.bulkOrderCapable}
            bulkOrderMinQuantity={business.bulkOrderMinQuantity}
            tiers={business.bulkOrderDiscountTiers}
          />
          <BusinessVideoUpload
            businessId={business.id}
            videoUrl={business.videoUrl}
            videoTitle={business.videoTitle}
            videoDescription={business.videoDescription}
            videoThumbnailUrl={business.videoThumbnailUrl}
            onSaved={() => utils.businesses.getMyBusinesses.invalidate()}
          />
          <LicenseUploadSection businessId={business.id} businessName={business.name} />
          <QuestionsSection businessId={business.id} />
          <SupplierTypesEditor businessId={business.id} supplierTypes={business.supplierTypes} />
        </div>
      ))}

      {myBusinesses.length > 0 && (
        <div className="flex flex-col gap-1">
          <Link href="/business-settings/media" className="self-start text-sm text-gold-text hover:underline">
            Manage your business media &rarr;
          </Link>
          <Link href="/business-settings" className="self-start text-sm text-gold-text hover:underline">
            Manage your social media links &rarr;
          </Link>
        </div>
      )}

      {showNewForm ? (
        <form onSubmit={onSubmit} className="flex flex-col gap-5 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
          <h2 className="font-heading text-lg font-semibold text-foreground">
            {myBusinesses.length > 0 ? t('businessRegister.registerAnotherBusiness') : t('businessRegister.businessDetails')}
          </h2>

          {/* Advanced Business Registration Form -- Step 1's visual
              business-type cards. Distinct from `category` below (see
              BUSINESS_TYPE_VALUES's own schema comment) -- this is the
              entity's legal structure, optional, not required to submit. */}
          <div className="flex flex-col gap-1.5">
            <Label>{t('businessRegister.businessType')}</Label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {BUSINESS_TYPE_VALUES.map((type) => {
                const Icon = BUSINESS_TYPE_ICONS[type];
                const selected = businessType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setBusinessType(selected ? null : type)}
                    className="flex flex-col items-center gap-1.5 rounded-lg border p-3 text-center text-xs font-medium transition"
                    style={selected ? { borderColor: 'var(--gold)', backgroundColor: 'color-mix(in srgb, var(--gold) 10%, transparent)' } : { borderColor: 'var(--border)' }}
                  >
                    <Icon className="size-5" strokeWidth={1.75} />
                    {BUSINESS_TYPE_LABELS[type]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bizName">{t('businessRegister.businessName')}</Label>
            <Input id="bizName" value={name} onChange={(e) => setName(e.target.value)} required />
            {/* Advanced Business Registration Form -- Step 2's real-time
                uniqueness hint. Debounced (see `debouncedName` above),
                soft only -- see checkNameAvailability's own comment on
                why this is a UX nicety, not a hard constraint. */}
            {debouncedName.length >= 2 && nameAvailability.data && (
              <div className="flex flex-col gap-1 text-xs">
                {nameAvailability.data.available ? (
                  <span className="flex items-center gap-1 text-success">
                    <CheckCircle2 className="size-3.5" />
                    {t('businessRegister.nameAvailable')}
                  </span>
                ) : (
                  <>
                    <span className="text-error">{t('businessRegister.nameTaken')}</span>
                    {nameAvailability.data.suggestions.length > 0 && (
                      <span className="flex flex-wrap items-center gap-1.5 text-text-secondary">
                        {t('businessRegister.tryInstead')}
                        {nameAvailability.data.suggestions.map((s) => (
                          <button key={s} type="button" onClick={() => setName(s)} className="rounded-full border border-border px-2 py-0.5 font-medium text-foreground hover:opacity-80">
                            {s}
                          </button>
                        ))}
                      </span>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bizCategory">{t('businessRegister.category')}</Label>

            {/* Advanced Business Registration Form -- Step 1's "AI
                category suggestion." Only offered while the visitor
                hasn't touched the category picker themselves
                (`categoryTouched`) -- a confirmed manual pick is never
                second-guessed by a later AI response landing. */}
            {categorySuggestion.data && categorySuggestion.data.category !== category && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border p-2.5 text-xs" style={{ borderColor: 'var(--gold)' }}>
                <Sparkles className="size-3.5 shrink-0" style={{ color: 'var(--gold)' }} />
                <span className="text-text-secondary">
                  {t('businessRegister.categoryDetected', { category: CATEGORY_LABELS[categorySuggestion.data.category] ?? categorySuggestion.data.category })}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCategory(categorySuggestion.data!.category);
                    setCategoryTouched(true);
                  }}
                  className="ml-auto rounded-full px-2.5 py-1 font-medium text-white"
                  style={{ backgroundColor: 'var(--gold)' }}
                >
                  {t('businessRegister.confirmCategory')}
                </button>
              </div>
            )}

            <Input
              placeholder={t('businessRegister.searchCategories')}
              value={categorySearch}
              onChange={(e) => setCategorySearch(e.target.value)}
              aria-controls="bizCategoryList"
            />
            <p className="text-xs text-text-secondary">{t('businessRegister.categoriesAvailable', { count: filteredCategories.length })}</p>
            <div id="bizCategoryList" className="flex max-h-48 flex-col gap-1 overflow-y-auto rounded-lg border border-border p-1.5">
              {filteredCategories.map((c) => {
                const selected = category === c;
                const facetCount = categoryCounts.data?.find((f) => f.category === c)?.count;
                return (
                  <button
                    key={c}
                    id={`bizCategory-${c}`}
                    type="button"
                    onClick={() => {
                      setCategory(c);
                      setCategoryTouched(true);
                    }}
                    className="flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-sm"
                    style={selected ? { backgroundColor: 'color-mix(in srgb, var(--gold) 12%, transparent)', color: 'var(--gold-text)' } : undefined}
                  >
                    {CATEGORY_LABELS[c] ?? c}
                    {facetCount != null && facetCount > 0 && <span className="text-xs opacity-70">{facetCount}</span>}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-text-secondary">{t('businessRegister.categoryHelp')}</p>
            {CATEGORIES_REQUIRING_LICENSE_VERIFICATION.has(category) && (
              <p className="rounded-md bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-600">{t('businessRegister.categoryRequiresLicense')}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bizDescription">{t('businessRegister.description')}</Label>
            <Textarea id="bizDescription" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={4000} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="bizPhone">{t('businessRegister.phone')}</Label>
              <Input id="bizPhone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="bizEmail">{t('businessRegister.email')}</Label>
              <Input id="bizEmail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bizArea">{t('businessRegister.area')}</Label>
            <PlacesAutocompleteInput
              id="bizArea"
              value={area}
              onChange={(v) => {
                setArea(v);
                setPlaceLatitude(null);
                setPlaceLongitude(null);
              }}
              onPlaceSelect={(place) => {
                setArea(place.address);
                setPlaceLatitude(place.latitude);
                setPlaceLongitude(place.longitude);
              }}
              placeholder={t('businessRegister.areaPlaceholder')}
            />
          </div>

          {/* SEO Phase 4.1 task 3 — new required field, see this file's
              own comment on the `address` state above for why it's here
              at all. Plain free-text street address, same as every
              other business's existing `address` column (no structured
              street/city/postal split anywhere on this table). */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bizAddress">{t('businessRegister.address')}</Label>
            <Textarea
              id="bizAddress"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              rows={2}
              maxLength={2000}
              placeholder={t('businessRegister.addressPlaceholder')}
              required
            />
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
            disabled={registerBusiness.isPending || (!!HCAPTCHA_SITE_KEY && !captchaToken)}
            className="w-full bg-gold text-gold-foreground hover:bg-gold/85 disabled:opacity-50 sm:w-auto sm:self-start"
          >
            {registerBusiness.isPending ? t('businessRegister.registering') : t('businessRegister.registerBusiness')}
          </Button>
        </form>
      ) : (
        <Button type="button" variant="outline" className="self-start" onClick={() => setShowNewForm(true)}>
          {t('businessRegister.registerAnotherBusiness')}
        </Button>
      )}
    </div>
  );
}

const VERIFICATION_STATUS_COPY: Record<string, { label: string; className: string }> = {
  unverified: { label: 'Not yet submitted for verification', className: 'text-text-secondary' },
  pending: { label: 'Verification pending admin review', className: 'text-amber-600' },
  verified: { label: 'Verified Business', className: 'text-success' },
  rejected: { label: 'Verification was not approved', className: 'text-error' },
};

// Registration Phase 4.2 — "notes display to business owner" (the
// brief's own verify checklist). `business.getVerificationStatus` only
// includes `notes` for the caller who owns this business (see
// businesses.ts's own comment on that procedure) — this component is
// only ever rendered for the signed-in owner's own businesses
// (`getMyBusinesses`), so that condition is always satisfied here.
function VerificationStatusBanner({ businessId }: { businessId: string }) {
  const { data } = trpc.businesses.getVerificationStatus.useQuery({ businessId });
  if (!data) return null;
  const copy = VERIFICATION_STATUS_COPY[data.status] ?? { label: data.status, className: 'text-text-secondary' };

  return (
    <div className="flex flex-col gap-1 rounded-lg bg-muted/40 p-3">
      <p className={`text-sm font-medium ${copy.className}`}>{copy.label}</p>
      {data.status === 'rejected' && data.notes && <p className="text-xs text-text-secondary">Reviewer notes: {data.notes}</p>}
    </div>
  );
}

// Registration Phase 4.3 — the only way an owner can set
// `businesses.businessHours`, which the `business_hours` compliance
// check reads. Auto-saves on blur, same "instant, not a big form
// submit" pattern as the rest of this file's sub-sections.
function BusinessHoursEditor({ businessId, businessHours }: { businessId: string; businessHours: string | null }) {
  const utils = trpc.useUtils();
  const [value, setValue] = useState(businessHours ?? '');
  const [saved, setSaved] = useState(false);
  const update = trpc.businesses.updateMyBusiness.useMutation({
    onSuccess: () => {
      utils.businesses.getMyBusinesses.invalidate();
      setSaved(true);
    },
  });

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`hours-${businessId}`}>Business hours</Label>
      <Input
        id={`hours-${businessId}`}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setSaved(false);
        }}
        onBlur={() => {
          if (value.trim() !== (businessHours ?? '')) update.mutate({ id: businessId, businessHours: value.trim() || undefined });
        }}
        maxLength={500}
        placeholder="e.g. Mon-Sat 9am-9pm, Fri 2pm-9pm"
      />
      {saved && (
        <p aria-live="polite" className="text-xs text-success">
          Saved.
        </p>
      )}
    </div>
  );
}

// SEO Phase 5.2 task 3 -- "/business-register requires alt text on logo
// upload" (form blocks submit if empty). No self-service logo upload
// existed before this phase (see businesses.ts's own comment on
// `uploadLogo`); this is the missing prerequisite UI, modeled on
// LicenseUploadSection's own drag/drop + file input shape right below,
// minus OCR (a logo has no fields to extract).
function LogoUploadSection({
  businessId,
  businessName,
  logoUrl,
  logoAltText,
}: {
  businessId: string;
  businessName: string;
  logoUrl: string | null;
  logoAltText: string | null;
}) {
  const utils = trpc.useUtils();
  const uploadLogo = trpc.businesses.uploadLogo.useMutation({
    onSuccess: () => utils.businesses.getMyBusinesses.invalidate(),
  });
  const removeLogo = trpc.businesses.removeLogo.useMutation({
    onSuccess: () => utils.businesses.getMyBusinesses.invalidate(),
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [altText, setAltText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleFile = (file: File | null) => {
    setError(null);
    if (!file) return;
    if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
      setError('Logo must be JPEG or PNG.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError('Logo must be 10MB or smaller.');
      return;
    }
    setPendingFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setAltText(logoAltText ?? '');
  };

  const onSave = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!pendingFile) return;
    // Client-side mirror of uploadLogo's own required altText.min(1) --
    // checked before the round trip, same "form blocks submit if empty"
    // pattern the task itself asks for.
    if (!altText.trim()) {
      setError('Add alt text for your logo.');
      return;
    }
    try {
      const dataBase64 = await fileToBase64(pendingFile);
      await uploadLogo.mutateAsync({
        businessId,
        logoAltText: altText.trim(),
        file: { filename: pendingFile.name, contentType: pendingFile.type as (typeof ACCEPTED_TYPES)[number], dataBase64 },
      });
      setPendingFile(null);
      setPreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload logo.');
    }
  };

  const onRemove = async () => {
    try {
      await removeLogo.mutateAsync({ businessId });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove logo.');
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium text-foreground">Logo</p>
      <div className="flex items-center gap-3">
        <div className="relative size-16 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- local blob preview before upload
            <img src={previewUrl} alt="Logo preview" className="size-full object-cover" />
          ) : logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- local-storage upload, no configured image domain to optimize against
            <img src={logoUrl} alt={logoAltText || `${businessName} - Logo`} className="size-full object-cover" />
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={uploadLogo.isPending}>
            <UploadCloud className="size-3.5" />
            {logoUrl ? 'Change logo' : 'Add logo'}
          </Button>
          {logoUrl && !pendingFile && (
            <Button type="button" variant="outline" size="sm" onClick={onRemove} disabled={removeLogo.isPending}>
              {removeLogo.isPending ? 'Removing...' : 'Remove'}
            </Button>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_TYPES.join(',')}
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
        />
      </div>

      {pendingFile && (
        <form onSubmit={onSave} className="flex flex-col gap-2 rounded-lg bg-muted/40 p-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`logo-alt-${businessId}`}>Alt text (required)</Label>
            <Input
              id={`logo-alt-${businessId}`}
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
              placeholder={`e.g. "${businessName} - Logo"`}
              maxLength={300}
              required
            />
          </div>
          <Button type="submit" disabled={uploadLogo.isPending} className="w-full bg-gold text-foreground hover:bg-gold/85 sm:w-auto sm:self-start">
            {uploadLogo.isPending ? 'Uploading...' : 'Save logo'}
          </Button>
        </form>
      )}

      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}

// SEO Phase 7.2 — owner-facing "answer a question" dashboard, same
// "existing business card, one editor per concern" placement as every
// other section here. Pending (unanswered) questions render an inline
// answer form; already-answered ones render as a plain read-only Q&A
// pair (no edit affordance — same "one-shot, no edit UI" posture
// `OwnerReplyForm` (business-reviews-section.tsx) already established
// for review replies).
function QuestionAnswerForm({ questionId, businessId }: { questionId: string; businessId: string }) {
  const utils = trpc.useUtils();
  const [answerText, setAnswerText] = useState('');
  const answerQuestion = trpc.businesses.answerQuestion.useMutation({
    onSuccess: () => utils.businesses.getMyBusinessQuestions.invalidate({ businessId }),
  });

  const onSubmit = () => {
    if (!answerText.trim()) return;
    answerQuestion.mutate({ id: questionId, answerText: answerText.trim() });
  };

  return (
    <div className="mt-2 flex flex-col gap-2">
      <Textarea
        value={answerText}
        onChange={(e) => setAnswerText(e.target.value.slice(0, 2000))}
        placeholder="Answer this question..."
        rows={2}
      />
      <div className="flex items-center justify-between">
        {answerQuestion.error && <p className="text-xs text-error">{answerQuestion.error.message}</p>}
        <Button
          type="button"
          size="sm"
          onClick={onSubmit}
          disabled={!answerText.trim() || answerQuestion.isPending}
          className="ml-auto bg-gold text-foreground hover:bg-gold/85"
        >
          {answerQuestion.isPending ? 'Posting...' : 'Post answer'}
        </Button>
      </div>
    </div>
  );
}

function QuestionsSection({ businessId }: { businessId: string }) {
  const { data: questions, isLoading } = trpc.businesses.getMyBusinessQuestions.useQuery({ businessId });
  const pending = questions?.filter((q) => !q.answerText) ?? [];
  const answered = questions?.filter((q) => q.answerText) ?? [];

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium text-foreground">Questions & Answers</p>
      {isLoading ? (
        <Skeleton className="h-16 rounded-lg" />
      ) : questions && questions.length === 0 ? (
        <p className="text-sm text-text-secondary">No questions yet.</p>
      ) : (
        <>
          {pending.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-xs font-medium text-amber-600">{pending.length} awaiting your answer</p>
              {pending.map((q) => (
                <div key={q.id} className="rounded-lg border border-border p-3">
                  <p className="text-sm font-medium text-foreground">{q.question}</p>
                  <p className="text-xs text-text-secondary">Asked by {q.askerName}</p>
                  <QuestionAnswerForm questionId={q.id} businessId={businessId} />
                </div>
              ))}
            </div>
          )}
          {answered.length > 0 && (
            <div className="flex flex-col gap-2">
              {answered.map((q) => (
                <div key={q.id} className="rounded-lg border border-border bg-muted/30 p-3">
                  <p className="text-sm font-medium text-foreground">{q.question}</p>
                  <p className="mt-1 text-sm text-text-secondary">{q.answerText}</p>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

type LicenseRow = { id: string; licenseNumber: string; issuer: string | null; expiryDate: Date | null; isVerified: boolean };

type LicenseDocument = { id: string; businessId: string; ocrExtractedData: { businessName: string | null; licenseNumber: string | null; issuer: string | null; expiryDate: string | null } | null };

const MAX_IMAGE_DIMENSION = 2000;
const COMPRESSED_JPEG_QUALITY = 0.85;

// Advanced Business Registration Form -- "auto-compress images before
// upload." No image library exists anywhere in this codebase (see
// PhotoCropModal's own comment) -- plain <canvas> downscale+re-encode,
// same posture. PDFs are left untouched -- compressing a PDF needs a
// real PDF library, not a canvas trick, and this app has none (same
// disclosed gap as PDF thumbnailing below).
async function compressImageFile(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(bitmap.width, bitmap.height));
  if (scale >= 1) return file;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

  const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', COMPRESSED_JPEG_QUALITY));
  if (!blob) return file;
  return new File([blob], file.name.replace(/\.\w+$/, '.jpg'), { type: 'image/jpeg' });
}

// XHR, not fetch -- the only reasonably simple way to get real upload
// progress events in the browser, same reasoning as business-video-
// upload.tsx's own `uploadVideoWithProgress`.
function uploadLicenseWithProgress(file: File, businessId: string, onProgress: (pct: number) => void): Promise<LicenseDocument> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/businesses/upload-license');
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      try {
        const body = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) resolve(body);
        else reject(new Error(body?.error ?? 'License upload failed.'));
      } catch {
        reject(new Error('License upload failed.'));
      }
    };
    xhr.onerror = () => reject(new Error('License upload failed.'));
    const form = new FormData();
    form.append('license', file);
    form.append('businessId', businessId);
    xhr.send(form);
  });
}

function LicenseUploadSection({ businessId, businessName }: { businessId: string; businessName: string }) {
  const { t } = useTranslations();
  const utils = trpc.useUtils();
  const licenses = trpc.businesses.getLicenses.useQuery({ businessId });
  const saveLicenseDetails = trpc.businesses.saveLicenseDetails.useMutation({
    onSuccess: () => utils.businesses.getLicenses.invalidate({ businessId }),
  });
  const updateBusinessName = trpc.businesses.updateMyBusiness.useMutation({
    onSuccess: () => utils.businesses.getMyBusinesses.invalidate(),
  });

  const [dragOver, setDragOver] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPdf, setIsPdf] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [extractedName, setExtractedName] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [issuer, setIssuer] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [saved, setSaved] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File | null) => {
    setUploadError(null);
    setSaved(false);
    if (!file) return;
    if (!(LICENSE_ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
      setUploadError(t('businessRegister.errors.licenseType'));
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError(t('businessRegister.errors.licenseSize'));
      return;
    }
    const pdf = file.type === 'application/pdf';
    setIsPdf(pdf);
    setPreviewUrl(pdf ? null : URL.createObjectURL(file));
    setIsUploading(true);
    setUploadProgress(0);
    try {
      const uploadFile = pdf ? file : await compressImageFile(file);
      const document = await uploadLicenseWithProgress(uploadFile, businessId, setUploadProgress);
      const fields = document.ocrExtractedData;
      setExtractedName(fields?.businessName ?? businessName);
      setLicenseNumber(fields?.licenseNumber ?? '');
      setIssuer(fields?.issuer ?? '');
      setExpiryDate(fields?.expiryDate ?? '');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : t('businessRegister.errors.licenseProcessFailed'));
    } finally {
      setIsUploading(false);
    }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files?.[0] ?? null);
  };

  const onSaveDetails = async () => {
    setUploadError(null);
    if (!licenseNumber.trim()) {
      setUploadError(t('businessRegister.errors.licenseNumberRequired'));
      return;
    }
    try {
      await saveLicenseDetails.mutateAsync({
        businessId,
        licenseNumber: licenseNumber.trim(),
        issuer: issuer.trim() || undefined,
        expiryDate: expiryDate.trim() || undefined,
      });
      if (extractedName.trim() && extractedName.trim() !== businessName) {
        await updateBusinessName.mutateAsync({ id: businessId, name: extractedName.trim() });
      }
      setSaved(true);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : t('businessRegister.errors.licenseSaveFailed'));
    }
  };

  const latestLicense: LicenseRow | undefined = licenses.data?.[0];
  // A PDF upload clears `previewUrl` (no thumbnail-rendering capability
  // for PDFs -- see compressImageFile's own comment on why this app has
  // no PDF library either) but still counts as "a file was selected."
  const hasFile = previewUrl != null || isPdf;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium text-foreground">{t('businessRegister.tradeLicense')}</p>

      {latestLicense && !hasFile && (
        <p className="text-sm text-text-secondary">
          On file: {latestLicense.licenseNumber} —{' '}
          <span className={latestLicense.isVerified ? 'text-success font-medium' : ''}>
            {latestLicense.isVerified ? 'Verified' : 'Pending review'}
          </span>
        </p>
      )}

      <div
        role="button"
        tabIndex={0}
        aria-label="Upload trade license"
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed p-6 text-center transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${
          dragOver ? 'border-gold bg-gold/5' : 'border-border'
        }`}
      >
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob preview, no configured image domain to optimize against
          <img src={previewUrl} alt="License preview" className="max-h-40 rounded object-contain" />
        ) : isPdf ? (
          <FileText className="size-8 text-text-secondary" strokeWidth={1.5} />
        ) : (
          <UploadCloud className="size-8 text-text-secondary" strokeWidth={1.5} />
        )}
        <p className="text-sm text-text-secondary">{t('businessRegister.licenseDropHint')}</p>
        <input
          ref={fileInputRef}
          type="file"
          accept={LICENSE_ACCEPTED_TYPES.join(',')}
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
        />
      </div>

      {isUploading && (
        <div className="flex flex-col gap-1">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-gold transition-all duration-150" style={{ width: `${uploadProgress}%` }} />
          </div>
          <p aria-live="polite" className="flex items-center gap-1.5 text-sm text-text-secondary">
            <Loader2 className="size-4 animate-spin" />
            {uploadProgress < 100 ? `${t('businessRegister.licenseUploading')} ${uploadProgress}%` : t('businessRegister.licenseReading')}
          </p>
        </div>
      )}

      {uploadError && (
        <p role="alert" className="text-sm text-error">
          {uploadError}
        </p>
      )}

      {!isUploading && hasFile && (
        <div className="flex flex-col gap-3 rounded-lg bg-muted/40 p-4">
          <p className="text-xs text-text-secondary">{t('businessRegister.licenseConfirmHint')}</p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="flex items-start gap-2 rounded-lg border border-border bg-card p-2.5">
              <Store className="mt-1.5 size-4 shrink-0 text-text-secondary" strokeWidth={1.75} />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <Label htmlFor="extractedName" className="text-xs text-text-secondary">
                  Business name
                </Label>
                <Input id="extractedName" value={extractedName} onChange={(e) => setExtractedName(e.target.value)} />
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-lg border border-border bg-card p-2.5">
              <FileText className="mt-1.5 size-4 shrink-0 text-text-secondary" strokeWidth={1.75} />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <Label htmlFor="licenseNumber" className="text-xs text-text-secondary">
                  License number
                </Label>
                <Input id="licenseNumber" value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} />
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-lg border border-border bg-card p-2.5">
              <Award className="mt-1.5 size-4 shrink-0 text-text-secondary" strokeWidth={1.75} />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <Label htmlFor="issuer" className="text-xs text-text-secondary">
                  Issuing authority
                </Label>
                <Input id="issuer" value={issuer} onChange={(e) => setIssuer(e.target.value)} />
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-lg border border-border bg-card p-2.5">
              <CheckCircle2 className="mt-1.5 size-4 shrink-0 text-text-secondary" strokeWidth={1.75} />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <Label htmlFor="expiryDate" className="text-xs text-text-secondary">
                  Expiry date
                </Label>
                <Input id="expiryDate" type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
              </div>
            </div>
          </div>
          {saved && (
            <p aria-live="polite" className="flex items-center gap-1.5 text-sm text-success">
              <CheckCircle2 className="size-4" />
              {t('businessRegister.licenseSaved')}
            </p>
          )}
          <Button
            type="button"
            disabled={saveLicenseDetails.isPending}
            onClick={onSaveDetails}
            className="w-full bg-gold text-foreground hover:bg-gold/85 sm:w-auto sm:self-start"
          >
            {saveLicenseDetails.isPending ? t('businessRegister.savingLicense') : t('businessRegister.saveLicenseDetails')}
          </Button>
        </div>
      )}
    </div>
  );
}


// Business Directory Phase 8.2 task 3 — "/business-register business type
// selector (multi-select checkboxes with descriptions)." Lives in the
// per-business existing-business card (same section as BusinessHoursEditor
// and LicenseUploadSection above), not the "register a new business" form
// higher up in this file — a brand-new business has no id yet to attach
// supplier types to, and every other post-creation field on this table
// (hours, license, video) is already edited here rather than at initial
// registration. Explicit Save button (not BusinessHoursEditor's auto-save
// on blur) since `setSupplierTypes` requires at least one type — an
// auto-save-on-every-click model would either save an invalid empty
// selection mid-click or need its own suppressed-error state; a single
// explicit save avoids both.
function SupplierTypesEditor({ businessId, supplierTypes }: { businessId: string; supplierTypes: string[] }) {
  const utils = trpc.useUtils();
  const [selected, setSelected] = useState<string[]>(supplierTypes);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setSupplierTypes = trpc.businesses.setSupplierTypes.useMutation({
    onSuccess: () => {
      utils.businesses.getMyBusinesses.invalidate();
      setSaved(true);
      setError(null);
    },
  });

  const toggle = (type: string, checked: boolean) => {
    setSaved(false);
    setSelected((prev) => (checked ? [...prev, type] : prev.filter((t) => t !== type)));
  };

  const onSave = () => {
    setError(null);
    if (selected.length === 0) {
      setError('Pick at least one supplier type.');
      return;
    }
    setSupplierTypes.mutate({ businessId, types: selected as (typeof SUPPLIER_TYPE_VALUES)[number][] });
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium text-foreground">Supplier type</p>
      <p className="text-xs text-text-secondary">
        Tell buyers where your business sits in the supply chain. Pick every type that applies.
      </p>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {SUPPLIER_TYPE_VALUES.map((type) => {
          const Icon = SUPPLIER_TYPE_ICONS[type];
          return (
            <Label
              key={type}
              className="flex cursor-pointer items-start gap-2 rounded-lg border border-border p-3 text-foreground"
            >
              <Checkbox
                checked={selected.includes(type)}
                onCheckedChange={(c) => toggle(type, c === true)}
                className="mt-0.5"
              />
              <span className="flex flex-col gap-0.5">
                <span className="flex items-center gap-1.5 text-sm font-medium">
                  <Icon className="size-3.5 text-text-secondary" strokeWidth={1.75} />
                  {SUPPLIER_TYPE_LABELS[type]}
                </span>
                <span className="text-xs text-text-secondary">{SUPPLIER_TYPE_DESCRIPTIONS[type]}</span>
              </span>
            </Label>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
      {saved && !error && (
        <p aria-live="polite" className="text-xs text-success">
          Saved.
        </p>
      )}
      <Button
        type="button"
        disabled={setSupplierTypes.isPending}
        onClick={onSave}
        className="w-full bg-gold text-foreground hover:bg-gold/85 sm:w-auto sm:self-start"
      >
        {setSupplierTypes.isPending ? 'Saving...' : 'Save supplier type'}
      </Button>
    </div>
  );
}

// Business Directory Phase 8.3 -- the only way an owner can set
// businesses.foundedYear/employeeCount, which businesses.list and
// business.getCredentialsSummary both read for the credential chips.
// Same auto-save-on-blur pattern as BusinessHoursEditor right above --
// two independent number inputs, each only submitted if it actually
// changed and parses to a valid number, so leaving one field blank
// while editing the other never sends a stray empty value.
function CredentialDetailsEditor({
  businessId,
  foundedYear,
  employeeCount,
}: {
  businessId: string;
  foundedYear: number | null;
  employeeCount: number | null;
}) {
  const utils = trpc.useUtils();
  const [foundedYearInput, setFoundedYearInput] = useState(foundedYear != null ? String(foundedYear) : '');
  const [employeeCountInput, setEmployeeCountInput] = useState(employeeCount != null ? String(employeeCount) : '');
  const [saved, setSaved] = useState(false);
  const currentYear = new Date().getFullYear();
  const update = trpc.businesses.updateMyBusiness.useMutation({
    onSuccess: () => {
      utils.businesses.getMyBusinesses.invalidate();
      setSaved(true);
    },
  });

  const commitFoundedYear = () => {
    const trimmed = foundedYearInput.trim();
    if (trimmed === (foundedYear != null ? String(foundedYear) : '')) return;
    const parsed = trimmed === '' ? undefined : Number(trimmed);
    if (parsed != null && (!Number.isInteger(parsed) || parsed < 1900 || parsed > currentYear)) return;
    if (parsed !== undefined) update.mutate({ id: businessId, foundedYear: parsed });
  };

  const commitEmployeeCount = () => {
    const trimmed = employeeCountInput.trim();
    if (trimmed === (employeeCount != null ? String(employeeCount) : '')) return;
    const parsed = trimmed === '' ? undefined : Number(trimmed);
    if (parsed != null && (!Number.isInteger(parsed) || parsed < 0)) return;
    if (parsed !== undefined) update.mutate({ id: businessId, employeeCount: parsed });
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`founded-${businessId}`}>Founded year</Label>
        <Input
          id={`founded-${businessId}`}
          type="number"
          min={1900}
          max={currentYear}
          value={foundedYearInput}
          onChange={(e) => {
            setFoundedYearInput(e.target.value);
            setSaved(false);
          }}
          onBlur={commitFoundedYear}
          placeholder="e.g. 2010"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`employees-${businessId}`}>Employee count (optional)</Label>
        <Input
          id={`employees-${businessId}`}
          type="number"
          min={0}
          value={employeeCountInput}
          onChange={(e) => {
            setEmployeeCountInput(e.target.value);
            setSaved(false);
          }}
          onBlur={commitEmployeeCount}
          placeholder="e.g. 25"
        />
      </div>
      {saved && (
        <p aria-live="polite" className="text-xs text-success sm:col-span-2">
          Saved.
        </p>
      )}
    </div>
  );
}

type CertificationRow = {
  id: string;
  name: string;
  issuer: string | null;
  expiryDate: Date | string | null;
  certificateCategory: (typeof CERTIFICATE_CATEGORY_VALUES)[number];
};

// Business Directory Phase 8.3 -- minimal owner-facing CRUD for the new
// certifications table (see certifications.ts's own header comment for
// why this table exists at all).
//
// Business Directory Phase 8.4 -- extended with category selection at
// add-time (defaults to 'Other', same default the server applies) and
// up/down reordering. Reordering uses plain buttons calling
// `reorderCertifications`, not a drag library -- this codebase has no
// dnd-kit/react-sortable/similar dependency anywhere (`grep -rl
// dnd-kit package.json` before writing this came back empty), and this
// is the first reorderable list in the app, so introducing a new
// dependency for one small owner-facing list isn't worth it (see
// BLOCKERS.md #152). Rows render in the table's own `displayPriority`
// order (server default sort), so "move up" swaps a row's priority
// with the row above it -- a full reorder is just N-1 adjacent swaps
// away, sent as one `reorderCertifications` call per click (the whole
// list's current order, not a partial patch, matching that mutation's
// own all-or-nothing contract).
function CertificationsEditor({ businessId }: { businessId: string }) {
  const utils = trpc.useUtils();
  const certifications = trpc.businesses.getCertifications.useQuery({ businessId });
  const addCertification = trpc.businesses.addCertification.useMutation({
    onSuccess: () => {
      utils.businesses.getCertifications.invalidate({ businessId });
      setName('');
      setIssuer('');
      setExpiryDate('');
      setCategory('other');
    },
  });
  const deleteCertification = trpc.businesses.deleteCertification.useMutation({
    onSuccess: () => utils.businesses.getCertifications.invalidate({ businessId }),
  });
  const reorderCertifications = trpc.businesses.reorderCertifications.useMutation({
    onSuccess: () => utils.businesses.getCertifications.invalidate({ businessId }),
  });

  const [name, setName] = useState('');
  const [issuer, setIssuer] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [category, setCategory] = useState<(typeof CERTIFICATE_CATEGORY_VALUES)[number]>('other');
  const [error, setError] = useState<string | null>(null);

  const onAdd = () => {
    setError(null);
    if (!name.trim()) {
      setError('Certification name is required.');
      return;
    }
    addCertification.mutate({
      businessId,
      name: name.trim(),
      issuer: issuer.trim() || undefined,
      expiryDate: expiryDate.trim() || undefined,
      certificateCategory: category,
    });
  };

  const rows = (certifications.data as CertificationRow[] | undefined) ?? [];

  const moveRow = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= rows.length || reorderCertifications.isPending) return;
    const reordered = [...rows];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    reorderCertifications.mutate({ businessId, orderedIds: reordered.map((r) => r.id) });
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium text-foreground">Certifications</p>

      {rows.length > 0 && (
        <ul className="flex flex-col gap-2">
          {rows.map((cert, index) => (
            <li
              key={cert.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-border p-2.5 text-sm"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Award className="size-4 shrink-0 text-gold" strokeWidth={1.75} />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-medium text-foreground">{cert.name}</span>
                  <span className="flex flex-wrap items-center gap-1.5">
                    {cert.issuer && <span className="text-xs text-text-secondary">{cert.issuer}</span>}
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${CERTIFICATE_CATEGORY_STYLES[cert.certificateCategory].chip}`}>
                      {CERTIFICATE_CATEGORY_STYLES[cert.certificateCategory].label}
                    </span>
                  </span>
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  aria-label={`Move ${cert.name} up`}
                  disabled={index === 0 || reorderCertifications.isPending}
                  onClick={() => moveRow(index, -1)}
                  className="text-text-secondary hover:text-gold disabled:opacity-30"
                >
                  <ChevronUp className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${cert.name} down`}
                  disabled={index === rows.length - 1 || reorderCertifications.isPending}
                  onClick={() => moveRow(index, 1)}
                  className="text-text-secondary hover:text-gold disabled:opacity-30"
                >
                  <ChevronDown className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${cert.name}`}
                  onClick={() => deleteCertification.mutate({ id: cert.id })}
                  className="text-text-secondary hover:text-error"
                >
                  <Trash2 className="size-4" />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Certification name" />
        <Input value={issuer} onChange={(e) => setIssuer(e.target.value)} placeholder="Issuer (optional)" />
        <Input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
        <Select value={category} onValueChange={(v) => v && setCategory(v as typeof category)}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CERTIFICATE_CATEGORY_VALUES.map((c) => (
              <SelectItem key={c} value={c}>
                {CERTIFICATE_CATEGORY_STYLES[c].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
      <Button
        type="button"
        variant="outline"
        disabled={addCertification.isPending}
        onClick={onAdd}
        className="w-full sm:w-auto sm:self-start"
      >
        {addCertification.isPending ? 'Adding...' : 'Add certification'}
      </Button>
    </div>
  );
}



type BulkOrderTierInput = { qty: string; discountPercent: string };

// Business Directory Phase 9.3 task 3 -- "/business-register has 'Offer
// bulk discounts?' toggle + discount tier input form." Same card/editor
// convention as SupplierTypesEditor/CertificationsEditor above --
// local draft state, one mutation on explicit Save (not per-keystroke),
// full-replace semantics matching `setBulkOrderInfo`'s own contract.
// Disabling the toggle and saving does NOT clear the tier rows shown
// here or stored server-side -- same "don't force a re-type on
// re-enable" reasoning as the mutation itself (see BLOCKERS.md).
function BulkOrderEditor({
  businessId,
  bulkOrderCapable,
  bulkOrderMinQuantity,
  tiers,
}: {
  businessId: string;
  bulkOrderCapable: boolean;
  bulkOrderMinQuantity: number | null;
  tiers: { qty: number; discountPercent: number }[];
}) {
  const utils = trpc.useUtils();
  const [capable, setCapable] = useState(bulkOrderCapable);
  const [minQuantity, setMinQuantity] = useState(bulkOrderMinQuantity != null ? String(bulkOrderMinQuantity) : '');
  const [rows, setRows] = useState<BulkOrderTierInput[]>(
    tiers.length > 0
      ? tiers.map((t) => ({ qty: String(t.qty), discountPercent: String(t.discountPercent) }))
      : [{ qty: '', discountPercent: '' }]
  );
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setBulkOrderInfo = trpc.businesses.setBulkOrderInfo.useMutation({
    onSuccess: () => {
      utils.businesses.getMyBusinesses.invalidate();
      setSaved(true);
      setError(null);
    },
  });

  const updateRow = (index: number, field: keyof BulkOrderTierInput, value: string) => {
    setSaved(false);
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, [field]: value } : r)));
  };

  const addRow = () => {
    setSaved(false);
    setRows((prev) => [...prev, { qty: '', discountPercent: '' }]);
  };

  const removeRow = (index: number) => {
    setSaved(false);
    setRows((prev) => prev.filter((_, i) => i !== index));
  };

  const onSave = () => {
    setError(null);
    const trimmedMin = minQuantity.trim();
    const parsedMin = trimmedMin === '' ? null : Number(trimmedMin);
    if (parsedMin != null && (!Number.isInteger(parsedMin) || parsedMin < 1)) {
      setError('Minimum order quantity must be a whole number of 1 or more.');
      return;
    }

    const filledRows = rows.filter((r) => r.qty.trim() !== '' || r.discountPercent.trim() !== '');
    const parsedTiers: { qty: number; discountPercent: number }[] = [];
    for (const row of filledRows) {
      const qty = Number(row.qty);
      const discountPercent = Number(row.discountPercent);
      if (!Number.isInteger(qty) || qty < 1) {
        setError('Each tier needs a whole-number quantity of 1 or more.');
        return;
      }
      if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
        setError('Each tier\'s discount must be between 0 and 100%.');
        return;
      }
      parsedTiers.push({ qty, discountPercent });
    }

    setBulkOrderInfo.mutate({
      businessId,
      bulkOrderCapable: capable,
      bulkOrderMinQuantity: parsedMin,
      tiers: parsedTiers,
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
        <Percent className="size-4 text-emerald-600" strokeWidth={2} />
        Bulk ordering
      </p>
      <Label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-foreground">
        <Checkbox
          checked={capable}
          onCheckedChange={(c) => {
            setCapable(c === true);
            setSaved(false);
          }}
        />
        Offer bulk discounts?
      </Label>

      {capable && (
        <div className="flex flex-col gap-3 rounded-lg border border-border p-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`bulk-min-qty-${businessId}`}>Minimum order quantity for bulk pricing (optional)</Label>
            <Input
              id={`bulk-min-qty-${businessId}`}
              type="number"
              min={1}
              value={minQuantity}
              onChange={(e) => {
                setMinQuantity(e.target.value);
                setSaved(false);
              }}
              placeholder="e.g. 50"
              className="sm:w-56"
            />
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-xs text-text-secondary">Discount tiers -- e.g. 100+ units = 5% off, 500+ units = 10% off.</p>
            {rows.map((row, index) => (
              <div key={index} className="flex items-center gap-2">
                <Input
                  type="number"
                  min={1}
                  placeholder="Qty (e.g. 100)"
                  value={row.qty}
                  onChange={(e) => updateRow(index, 'qty', e.target.value)}
                  className="flex-1"
                />
                <Input
                  type="number"
                  min={0}
                  max={100}
                  placeholder="Discount % (e.g. 5)"
                  value={row.discountPercent}
                  onChange={(e) => updateRow(index, 'discountPercent', e.target.value)}
                  className="flex-1"
                />
                <button
                  type="button"
                  aria-label="Remove tier"
                  onClick={() => removeRow(index)}
                  className="shrink-0 text-text-secondary hover:text-error"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
            <Button type="button" variant="outline" onClick={addRow} className="w-fit gap-1.5">
              <Plus className="size-4" />
              Add tier
            </Button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
      {saved && !error && (
        <p aria-live="polite" className="text-xs text-success">
          Saved.
        </p>
      )}
      <Button
        type="button"
        disabled={setBulkOrderInfo.isPending}
        onClick={onSave}
        className="w-full bg-gold text-foreground hover:bg-gold/85 sm:w-auto sm:self-start"
      >
        {setBulkOrderInfo.isPending ? 'Saving...' : 'Save bulk ordering'}
      </Button>
    </div>
  );
}
