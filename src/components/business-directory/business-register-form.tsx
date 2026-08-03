'use client';

import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
  Percent,
  Plus,
  Sparkles,
  Trash2,
  UploadCloud,
  Clock,
  AlertCircle,
} from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RichTextEditor } from '@/components/editor/rich-text-editor';
import { htmlToPlainText } from '@/lib/sanitize-html';
import { queueMutation, isLikelyOfflineError } from '@/lib/offline-queue';
import { useOfflineQueueRetry } from '@/hooks/use-offline-queue-retry';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SUPPLIER_TYPE_VALUES, CERTIFICATE_CATEGORY_VALUES, UAE_EMIRATE_VALUES } from '@/server/db/schema/enums';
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
import { type BusinessType } from '@/lib/business-type';
import { LICENSE_VERIFICATION_TIER_COPY, type LicenseVerificationTier, CATEGORY_TREE_LEVEL1_LICENSE_TIER } from '@/lib/business-category-license-requirement';
import { BusinessTypeCards } from '@/components/business-directory/BusinessTypeCards';
import { CategoryTreeSelect, type SelectedCategory } from '@/components/business-directory/CategoryTreeSelect';
import { FormProgress } from '@/components/business-directory/FormProgress';
import { ExtractedDataEditor, type LicenseFieldsState } from '@/components/business-directory/ExtractedDataEditor';
import { LocationsManager } from '@/components/business-directory/LocationsManager';
import { OperatingHoursEditor } from '@/components/business-directory/OperatingHoursEditor';
import { DocumentsVerificationSection } from '@/components/business-directory/DocumentsVerificationSection';
import { OwnerAuthorizedPersonSection } from '@/components/business-directory/OwnerAuthorizedPersonSection';
import { ServicesAmenitiesSection } from '@/components/business-directory/ServicesAmenitiesSection';
import { ReviewLegalSection } from '@/components/business-directory/ReviewLegalSection';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png'] as const;
// Advanced Business Registration Form — trade-license uploads only (see
// LicenseUploadSection); LogoUploadSection above keeps the narrower
// `ACCEPTED_TYPES` (its own `uploadLogo` mutation has never accepted
// PDF and this phase has no reason to widen it).
const LICENSE_ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'application/pdf'] as const;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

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
  // Advanced Business Registration Form, round 2 -- `LicenseUploadSection`'s
  // own "license location != selected emirate" mismatch check.
  emirate: string | null;
  // Business Registration Steps 3-4 -- `OperatingHoursEditor`'s own
  // structured per-day hours + date-specific overrides.
  structuredHours: Partial<Record<'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun', { open: string; close: string }[]>> | null;
  holidayHours: { date: string; label?: string; closed: boolean; open?: string; close?: string }[];
  // Business Registration Steps 5-7 -- `OwnerAuthorizedPersonSection`'s
  // own contact auto-fill and `ServicesAmenitiesSection`'s own map
  // preview.
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  latitude: number | null;
  longitude: number | null;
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
  const [queuedOfflineMessage, setQueuedOfflineMessage] = useState(false);
  // PWA & Rich Text Phase 3 — real offline draft queueing for the
  // business registration submit (the task's own literal "business
  // description edit" named example — this form owns that field, both
  // at initial registration and via `updateMyBusiness` for an existing
  // business, see this component's own dual-purpose header comment).
  // `captchaToken` is deliberately dropped from the queued payload (see
  // the catch block below) — a CAPTCHA token is single-use/short-lived,
  // so retrying with a stale one would just fail again once back
  // online; a real, disclosed limitation of this scoped-down feature
  // (see BLOCKERS.md), not silently swept under the rug.
  useOfflineQueueRetry<Parameters<typeof registerBusiness.mutateAsync>[0]>('business-registration', (payload) => registerBusiness.mutateAsync(payload));

  const [name, setName] = useState('');
  const [businessType, setBusinessType] = useState<BusinessType | null>(null);
  // Advanced Business Registration Form, round 2 — the new hierarchical
  // tree replaces the prior phase's flat searchable category list. No
  // client-side default category anymore: `selectedCategory` starts
  // `null` and a real leaf pick is required before submit (see
  // `onSubmit`'s own check below).
  const [selectedCategory, setSelectedCategory] = useState<SelectedCategory | null>(null);
  const [showAiCategorySuggestion, setShowAiCategorySuggestion] = useState(false);
  // PWA & Rich Text Phase 3 — replaces the old plain `description`
  // state with the new RichTextEditor's raw HTML output. `description`
  // (plain) is now a derived value (`htmlToPlainText`), computed at the
  // few points that need it (draft snapshot, submit payload) rather
  // than tracked as a second state — the server re-derives the
  // authoritative plain text from `descriptionHtml` anyway once it's
  // present (see businesses.ts's own `resolveRichTextFields` call), so
  // this client-side derivation only needs to be "close enough" for
  // the draft-resume/empty-check logic below.
  const [descriptionHtml, setDescriptionHtml] = useState('');
  const description = htmlToPlainText(descriptionHtml);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  // Business Registration Steps 3-4 — Step 3's "Secondary phone
  // (optional)" and "WhatsApp number: toggle Same as primary or
  // different." `alternatePhone`/`whatsapp` already existed as owner-
  // editable columns (Business Directory Phase 11.2, via
  // `updateMyBusiness`) but had no field on this initial registration
  // form until now.
  const [alternatePhone, setAlternatePhone] = useState('');
  const [sameWhatsapp, setSameWhatsapp] = useState(true);
  const [whatsapp, setWhatsapp] = useState('');
  const [debouncedEmail, setDebouncedEmail] = useState('');
  useEffect(() => {
    const id = setTimeout(() => setDebouncedEmail(email.trim()), 400);
    return () => clearTimeout(id);
  }, [email]);
  const emailAvailability = trpc.businesses.checkEmailAvailability.useQuery(
    { email: debouncedEmail },
    { enabled: /.+@.+\..+/.test(debouncedEmail) }
  );
  const [area, setArea] = useState('');
  // Advanced Business Registration Form, round 2 — Step 2's "license
  // location != selected emirate" mismatch check needs a real emirate
  // selection (see `registerBusiness`'s own new optional `emirate`
  // input). Also feeds `ExtractedDataEditor`'s own mismatch warning.
  const [emirate, setEmirate] = useState<(typeof UAE_EMIRATE_VALUES)[number] | ''>('');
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

  const nameAvailability = trpc.businesses.checkNameAvailability.useQuery({ name: debouncedName }, { enabled: debouncedName.length >= 2 });
  // Advanced Business Registration Form, round 2 — the new tree-based
  // suggestion. Deliberately NOT automatic on every keystroke (unlike
  // the prior phase's flat-category auto-suggestion) — this task's own
  // brief describes an explicit "Get AI suggestion" button the user
  // clicks, so the query only runs once `showAiCategorySuggestion` is
  // true (set by that button's own click handler below).
  const categorySuggestion = trpc.businesses.suggestBusinessCategory.useQuery(
    { name: debouncedName },
    { enabled: showAiCategorySuggestion && debouncedName.length >= 3 }
  );

  // Advanced Business Registration Form, round 2 — Step 2's "Get AI
  // description" button. Same click-triggered pattern as the category
  // suggestion above, keyed off the current name + selected category so
  // a stale suggestion for a since-changed name/category is never shown.
  const [aiDescriptionRequested, setAiDescriptionRequested] = useState(false);
  const aiDescription = trpc.businesses.generateBusinessDescription.useQuery(
    { category: selectedCategory?.path ?? 'Other', name: debouncedName },
    { enabled: aiDescriptionRequested && debouncedName.length >= 2 && !!selectedCategory }
  );

  // Advanced Business Registration Form, round 2 — task's own
  // "auto-save every 30s to localStorage AND the database... Resume
  // registration entry point." This whole page is server-side auth-
  // gated (see `/business-register/page.tsx`'s own `redirect('/login...')`
  // above every render of this component), so `saveRegistrationDraft`/
  // `getRegistrationDraft` (both `protectedProcedure`) never need an
  // extra "is the user signed in" guard here — localStorage is still
  // written too (task's own literal "AND"), which is what actually
  // survives a page reload before the very first 30s DB save fires.
  const LOCAL_DRAFT_KEY = 'business-register-draft';
  const draftMutation = trpc.businesses.saveRegistrationDraft.useMutation();
  const draftQuery = trpc.businesses.getRegistrationDraft.useQuery(undefined, { enabled: showNewForm });
  const clearDraftMutation = trpc.businesses.clearRegistrationDraft.useMutation();
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [resumeBannerDismissed, setResumeBannerDismissed] = useState(false);

  const buildDraftSnapshot = () => ({
    name,
    businessType,
    selectedCategory,
    descriptionHtml,
    phone,
    email,
    area,
    address,
    emirate,
    alternatePhone,
    whatsapp,
    sameWhatsapp,
  });

  const applyDraftSnapshot = (snapshot: ReturnType<typeof buildDraftSnapshot>) => {
    if (typeof snapshot.name === 'string') setName(snapshot.name);
    if (snapshot.businessType) setBusinessType(snapshot.businessType as BusinessType);
    if (snapshot.selectedCategory) setSelectedCategory(snapshot.selectedCategory as SelectedCategory);
    if (typeof snapshot.descriptionHtml === 'string') setDescriptionHtml(snapshot.descriptionHtml);
    if (typeof snapshot.phone === 'string') setPhone(snapshot.phone);
    if (typeof snapshot.email === 'string') setEmail(snapshot.email);
    if (typeof snapshot.area === 'string') setArea(snapshot.area);
    if (typeof snapshot.address === 'string') setAddress(snapshot.address);
    if (typeof snapshot.emirate === 'string') setEmirate(snapshot.emirate as typeof emirate);
    if (typeof snapshot.alternatePhone === 'string') setAlternatePhone(snapshot.alternatePhone);
    if (typeof snapshot.whatsapp === 'string') setWhatsapp(snapshot.whatsapp);
    if (typeof snapshot.sameWhatsapp === 'boolean') setSameWhatsapp(snapshot.sameWhatsapp);
  };

  const saveDraftNow = async () => {
    const snapshot = buildDraftSnapshot();
    // Nothing worth resuming yet — an all-empty form isn't a draft.
    if (!snapshot.name && !snapshot.selectedCategory && !snapshot.descriptionHtml) return;
    setIsSavingDraft(true);
    try {
      localStorage.setItem(LOCAL_DRAFT_KEY, JSON.stringify(snapshot));
      await draftMutation.mutateAsync({ formData: snapshot });
      setLastSavedAt(Date.now());
    } catch (err) {
      console.error('[business-register-form] draft auto-save failed:', err);
    } finally {
      setIsSavingDraft(false);
    }
  };

  const clearDraft = () => {
    localStorage.removeItem(LOCAL_DRAFT_KEY);
    clearDraftMutation.mutate();
    setLastSavedAt(null);
  };

  // 30s auto-save interval — task's own literal cadence. The interval
  // itself is created exactly once per `showNewForm` transition (not
  // recreated on every keystroke, which would otherwise keep resetting
  // a 30s timer and starve it during an active typing burst); it always
  // calls the LATEST `saveDraftNow` via a ref kept current by its own
  // effect (this repo's React Compiler lint config flags a direct
  // `ref.current = ...` assignment in the render body itself — "Cannot
  // access refs during render" — so the ref update runs in a
  // dependency-free `useEffect`, which fires after every commit, same
  // "latest callback in a stable interval" pattern, just moved to the
  // one place ref writes are allowed).
  const saveDraftNowRef = useRef(saveDraftNow);
  useEffect(() => {
    saveDraftNowRef.current = saveDraftNow;
  });
  useEffect(() => {
    if (!showNewForm) return;
    const id = setInterval(() => saveDraftNowRef.current(), 30_000);
    return () => clearInterval(id);
  }, [showNewForm]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (name.trim().length < 1) {
      setFormError(t('businessRegister.errors.nameRequired'));
      return;
    }
    // Advanced Business Registration Form, round 2 — client-side mirror
    // of registerBusiness's own "pick a category" requirement (see that
    // mutation's own comment on why `category`/`categoryId` are both
    // optional at the schema level but at least one is required).
    if (!selectedCategory) {
      setFormError('Please pick a business category.');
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
    const payload = {
      name: name.trim(),
      categoryId: selectedCategory.id,
      businessType: businessType ?? undefined,
      description: description.trim() || undefined,
      descriptionHtml: descriptionHtml.trim() || undefined,
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      alternatePhone: alternatePhone.trim() || undefined,
      whatsapp: (sameWhatsapp ? phone : whatsapp).trim() || undefined,
      area: area.trim(),
      address: address.trim(),
      latitude: placeLatitude ?? undefined,
      longitude: placeLongitude ?? undefined,
      emirate: emirate || undefined,
      captchaToken: captchaToken ?? undefined,
    };
    try {
      await registerBusiness.mutateAsync(payload);
      setName('');
      setBusinessType(null);
      setSelectedCategory(null);
      setShowAiCategorySuggestion(false);
      setDescriptionHtml('');
      setPhone('');
      setEmail('');
      setAlternatePhone('');
      setWhatsapp('');
      setSameWhatsapp(true);
      setArea('');
      setAddress('');
      setEmirate('');
      setPlaceLatitude(null);
      setPlaceLongitude(null);
      setCaptchaToken(null);
      clearDraft();
    } catch (err) {
      if (isLikelyOfflineError(err)) {
        // CAPTCHA token deliberately dropped — see the hook comment above.
        await queueMutation('business-registration', { ...payload, captchaToken: undefined });
        setQueuedOfflineMessage(true);
        clearDraft();
        return;
      }
      setFormError(err instanceof Error ? err.message : t('businessRegister.errors.registerFailed'));
      setCaptchaToken(null);
      setCaptchaKey((k) => k + 1);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {myBusinesses.map((business) => (
        <div key={business.id} id={`business-info-${business.id}`} className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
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
          <div id={`verification-section-${business.id}`}>
            <VerificationStatusBanner businessId={business.id} />
          </div>
          <BusinessHoursEditor businessId={business.id} businessHours={business.businessHours} />
          <OperatingHoursEditor businessId={business.id} structuredHours={business.structuredHours} holidayHours={business.holidayHours} />
          <div id={`location-section-${business.id}`}>
            <LocationsManager businessId={business.id} />
          </div>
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
          <LicenseUploadSection businessId={business.id} businessName={business.name} emirate={business.emirate} />
          <div id={`documents-section-${business.id}`}>
            <DocumentsVerificationSection businessId={business.id} businessName={business.name} />
          </div>
          <QuestionsSection businessId={business.id} />
          <SupplierTypesEditor businessId={business.id} supplierTypes={business.supplierTypes} />
          <OwnerAuthorizedPersonSection
            businessId={business.id}
            businessPhone={business.phone}
            businessWhatsapp={business.whatsapp}
            businessEmail={business.email}
          />
          <ServicesAmenitiesSection businessId={business.id} latitude={business.latitude} longitude={business.longitude} />
          <ReviewLegalSection businessId={business.id} />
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

          {/* Advanced Business Registration Form, round 2 — task's own
              "Resume registration" entry point. Only shown once the draft
              query has actually resolved with a real, non-empty saved
              draft, and dismissible without discarding the draft itself
              (a user who dismisses can still keep typing a fresh
              registration; the draft is only ever cleared by explicitly
              resuming-then-submitting, or by `clearDraft` on a
              successful new registration). */}
          {!resumeBannerDismissed && draftQuery.data && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border p-3 text-sm" style={{ borderColor: 'var(--gold)' }}>
              <Clock className="size-4 shrink-0" style={{ color: 'var(--gold)' }} />
              <span className="text-text-secondary">You have a registration in progress. Resume where you left off?</span>
              <div className="ml-auto flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    applyDraftSnapshot(draftQuery.data!.formData as ReturnType<typeof buildDraftSnapshot>);
                    setResumeBannerDismissed(true);
                  }}
                  className="bg-gold text-foreground hover:bg-gold/85"
                >
                  Resume registration
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setResumeBannerDismissed(true)}>
                  Dismiss
                </Button>
              </div>
            </div>
          )}

          <FormProgress steps={['Business Type & Category', 'Business Details & License']} currentStep={selectedCategory ? 2 : 1} />

          {/* Advanced Business Registration Form -- Step 1's visual
              business-type cards. Distinct from category below (see
              BUSINESS_TYPE_VALUES's own schema comment) -- this is the
              entity's legal structure, optional, not required to submit. */}
          <div className="flex flex-col gap-1.5">
            <Label>{t('businessRegister.businessType')}</Label>
            <BusinessTypeCards value={businessType} onChange={setBusinessType} />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bizName">{t('businessRegister.businessName')}</Label>
            <Input id="bizName" value={name} onChange={(e) => setName(e.target.value)} required />
            {/* Advanced Business Registration Form, round 2 -- Step 2's
                3-tier real-time uniqueness hint (green available / orange
                similar name exists / red already registered). Debounced
                (see `debouncedName` above), soft only -- see
                checkNameAvailability's own comment on why this is a UX
                nicety, not a hard constraint. */}
            {debouncedName.length >= 2 && nameAvailability.data && (
              <div className="flex flex-col gap-1 text-xs">
                {nameAvailability.data.status === 'available' && (
                  <span className="flex items-center gap-1 text-success">
                    <CheckCircle2 className="size-3.5" />
                    {t('businessRegister.nameAvailable')}
                  </span>
                )}
                {nameAvailability.data.status === 'similar' && (
                  <span className="flex items-center gap-1 text-amber-600">
                    <AlertCircle className="size-3.5" />
                    Similar name exists — &ldquo;{nameAvailability.data.similarTo}&rdquo; is already registered.
                  </span>
                )}
                {nameAvailability.data.status === 'taken' && (
                  <>
                    <span className="flex items-center gap-1 text-error">
                      <AlertCircle className="size-3.5" />
                      {t('businessRegister.nameTaken')}
                    </span>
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

            {/* Advanced Business Registration Form, round 2 -- Step 1's
                "Get AI suggestion" button + result card
                (Confirm/Browse-manually), against the new hierarchical
                tree. Deliberately opt-in (button click), not automatic --
                see `categorySuggestion`'s own comment above. */}
            {!showAiCategorySuggestion ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={debouncedName.length < 3}
                onClick={() => setShowAiCategorySuggestion(true)}
                className="w-fit gap-1.5 min-h-11"
              >
                <Sparkles className="size-3.5" />
                Get AI suggestion
              </Button>
            ) : categorySuggestion.isLoading ? (
              <p className="flex items-center gap-1.5 text-xs text-text-secondary">
                <Loader2 className="size-3.5 animate-spin" />
                Analyzing &ldquo;{debouncedName}&rdquo;...
              </p>
            ) : categorySuggestion.data ? (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border p-2.5 text-xs" style={{ borderColor: 'var(--gold)' }}>
                <Sparkles className="size-3.5 shrink-0" style={{ color: 'var(--gold)' }} />
                <span className="text-text-secondary">
                  {categorySuggestion.data.category} detected ({Math.round(categorySuggestion.data.confidence)}% confidence) &rarr; {categorySuggestion.data.path}
                </span>
                <div className="ml-auto flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory({ id: categorySuggestion.data!.categoryId, name: categorySuggestion.data!.category, path: categorySuggestion.data!.path, level1Slug: categorySuggestion.data!.path.split(' > ')[0] });
                      setShowAiCategorySuggestion(false);
                    }}
                    className="rounded-full px-2.5 py-1 font-medium text-white"
                    style={{ backgroundColor: 'var(--gold)' }}
                  >
                    {t('businessRegister.confirmCategory')}
                  </button>
                  <button type="button" onClick={() => setShowAiCategorySuggestion(false)} className="rounded-full border border-border px-2.5 py-1 font-medium text-foreground">
                    Browse manually
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-text-secondary">
                No confident suggestion — Anthropic AI may not be configured on this deployment, or the name was too ambiguous. Browse the tree below instead.
              </p>
            )}

            <CategoryTreeSelect value={selectedCategory} onSelect={setSelectedCategory} />
            <p className="text-xs text-text-secondary">{t('businessRegister.categoryHelp')}</p>
            {selectedCategory && CATEGORY_TREE_LEVEL1_LICENSE_TIER[selectedCategory.level1Slug] && (
              <p
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium ${
                  ({ green: 'bg-success/10 text-success', yellow: 'bg-amber-500/10 text-amber-600', red: 'bg-error/10 text-error' } as Record<LicenseVerificationTier, string>)[
                    CATEGORY_TREE_LEVEL1_LICENSE_TIER[selectedCategory.level1Slug]
                  ]
                }`}
              >
                {LICENSE_VERIFICATION_TIER_COPY[CATEGORY_TREE_LEVEL1_LICENSE_TIER[selectedCategory.level1Slug]].label}: {LICENSE_VERIFICATION_TIER_COPY[CATEGORY_TREE_LEVEL1_LICENSE_TIER[selectedCategory.level1Slug]].hint}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="bizDescription">{t('businessRegister.description')}</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={debouncedName.length < 2 || !selectedCategory}
                onClick={() => setAiDescriptionRequested(true)}
                className="gap-1.5 min-h-9"
              >
                <Sparkles className="size-3.5" />
                {aiDescription.isFetching ? 'Generating...' : 'Get AI description'}
              </Button>
            </div>
            {aiDescriptionRequested && aiDescription.data && (
              <div className="flex flex-col gap-1.5 rounded-lg border p-2.5 text-xs" style={{ borderColor: 'var(--gold)' }}>
                {aiDescription.data.description ? (
                  <>
                    <p className="text-text-secondary">{aiDescription.data.description}</p>
                    <button
                      type="button"
                      onClick={() => {
                        const escaped = aiDescription.data!.description!.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                        setDescriptionHtml(`<p>${escaped}</p>`);
                        setAiDescriptionRequested(false);
                      }}
                      className="w-fit rounded-full px-2.5 py-1 font-medium text-white"
                      style={{ backgroundColor: 'var(--gold)' }}
                    >
                      Use this description
                    </button>
                  </>
                ) : (
                  <p className="text-text-secondary">No AI suggestion available — Anthropic AI may not be configured on this deployment. Write your own description below.</p>
                )}
              </div>
            )}
            {/* Advanced Business Registration Form, round 2 -- task's own
                "500-char cap with live counter." The server column
                (`businesses.description`) itself still allows up to
                4000 chars for backward compatibility with every
                pre-existing business description already stored past
                500 -- this is a new, tighter UI-level cap for a NEW
                registration only, not a retroactive column shrink. */}
            <RichTextEditor
              value={descriptionHtml}
              onChange={setDescriptionHtml}
              maxLength={500}
              placeholder="Describe your business…"
              ariaLabel={t('businessRegister.description')}
            />
          </div>

          {/* Advanced Business Registration Form, round 2 -- Step 2's
              "license location != selected emirate" mismatch check needs
              a real emirate selection; this column already existed
              (default 'Abu Dhabi') but had no UI on this form before. */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bizEmirate">Emirate</Label>
            <Select value={emirate || undefined} onValueChange={(v) => v && setEmirate(v as typeof emirate)}>
              <SelectTrigger id="bizEmirate" className="w-full">
                <SelectValue placeholder="Select emirate" />
              </SelectTrigger>
              <SelectContent>
                {UAE_EMIRATE_VALUES.map((e) => (
                  <SelectItem key={e} value={e}>
                    {e}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="bizPhone">{t('businessRegister.phone')}</Label>
              <Input id="bizPhone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="bizEmail">{t('businessRegister.email')}</Label>
              <Input id="bizEmail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              {debouncedEmail === email.trim() && /.+@.+\..+/.test(debouncedEmail) && emailAvailability.data && !emailAvailability.data.available && (
                <p className="text-xs text-text-secondary">Another business already uses this email.</p>
              )}
            </div>
          </div>

          {/* Business Registration Steps 3-4 — Step 3's "Secondary phone
              (optional)" and WhatsApp "Same as primary or different"
              toggle. */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="bizAlternatePhone">Secondary phone (optional)</Label>
              <Input id="bizAlternatePhone" type="tel" value={alternatePhone} onChange={(e) => setAlternatePhone(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="bizWhatsapp">WhatsApp</Label>
              <label className="flex items-center gap-1.5 text-xs text-text-secondary">
                <input type="checkbox" checked={sameWhatsapp} onChange={(e) => setSameWhatsapp(e.target.checked)} className="size-3.5" />
                Same as primary phone
              </label>
              {!sameWhatsapp && <Input id="bizWhatsapp" type="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />}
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
            <AddressVerifyButton address={address} emirate={emirate} onVerified={(lat, lng) => { setPlaceLatitude(lat); setPlaceLongitude(lng); }} />
          </div>

          {HCAPTCHA_SITE_KEY && (
            <HCaptcha key={captchaKey} sitekey={HCAPTCHA_SITE_KEY} onVerify={setCaptchaToken} onExpire={() => setCaptchaToken(null)} />
          )}

          {formError && (
            <p role="alert" className="text-sm text-error">
              {formError}
            </p>
          )}
          {queuedOfflineMessage && (
            <p role="status" className="text-sm text-text-secondary">
              You’re offline — this is saved on this device and will submit automatically once you’re back online.
            </p>
          )}

          {/* Advanced Business Registration Form, round 2 -- task's own
              "Saving.../Saved 2 minutes ago" indicator, reflecting the
              30s auto-save above plus an explicit manual save via "Save
              & Continue Later" right below. */}
          <DraftSaveIndicator isSaving={isSavingDraft} lastSavedAt={lastSavedAt} />

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="submit"
              disabled={registerBusiness.isPending || (!!HCAPTCHA_SITE_KEY && !captchaToken)}
              className="min-h-12 w-full bg-gold text-gold-foreground hover:bg-gold/85 disabled:opacity-50 sm:w-auto"
            >
              {registerBusiness.isPending ? t('businessRegister.registering') : t('businessRegister.registerBusiness')}
            </Button>
            <Button type="button" variant="outline" disabled={isSavingDraft} onClick={saveDraftNow} className="min-h-12 w-full sm:w-auto">
              {isSavingDraft ? 'Saving...' : 'Save & Continue Later'}
            </Button>
          </div>
        </form>
      ) : (
        <Button type="button" variant="outline" className="self-start" onClick={() => setShowNewForm(true)}>
          {t('businessRegister.registerAnotherBusiness')}
        </Button>
      )}
    </div>
  );
}

// Advanced Business Registration Form, round 2 — task's own "Saving...
// -> 'Saved 2 minutes ago' indicator." Self-contained: ticks its own
// 60s interval to keep the relative "X minutes ago" text fresh without
// forcing the whole (large) parent form to re-render every tick just
// for this one label.
function DraftSaveIndicator({ isSaving, lastSavedAt }: { isSaving: boolean; lastSavedAt: number | null }) {
  // `Date.now()` is an impure call this repo's React Compiler lint
  // config rejects directly in a render body, and calling `setState`
  // synchronously inside an effect body (rather than from an external
  // callback, e.g. a timer firing) is rejected too — so this counts
  // elapsed 60s ticks instead of diffing wall-clock time. `ticks` only
  // ever advances from the interval's own callback (a legitimate
  // "subscribe to an external timer, setState when it fires" effect,
  // exactly what the lint rule's own guidance describes); resetting it
  // back to 0 when `lastSavedAt` changes uses this codebase's own
  // established "track the last-seen prop value, adjust state directly
  // in the render body when it differs" pattern (same fix class as
  // `ProfessionModal`'s admin-panel-phase resync) rather than an effect.
  const [ticks, setTicks] = useState(0);
  const [seenSavedAt, setSeenSavedAt] = useState(lastSavedAt);
  if (lastSavedAt !== seenSavedAt) {
    setSeenSavedAt(lastSavedAt);
    setTicks(0);
  }
  useEffect(() => {
    const id = setInterval(() => setTicks((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  if (isSaving) {
    return (
      <p aria-live="polite" className="flex items-center gap-1.5 text-xs text-text-secondary">
        <Loader2 className="size-3.5 animate-spin" />
        Saving...
      </p>
    );
  }
  if (lastSavedAt == null) return null;

  const label = ticks < 1 ? 'just now' : `${ticks} minute${ticks === 1 ? '' : 's'} ago`;
  return (
    <p aria-live="polite" className="flex items-center gap-1.5 text-xs text-success">
      <CheckCircle2 className="size-3.5" />
      Saved {label}
    </p>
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

// Business Registration Steps 3-4 — Step 3's "Verify address" button on
// the initial registration form (the create-form counterpart to
// `LocationsManager`'s own identical button for branch locations).
function AddressVerifyButton({ address, emirate, onVerified }: { address: string; emirate: string; onVerified: (lat: number, lng: number) => void }) {
  const verifyAddress = trpc.geo.verifyAddress.useQuery({ address, emirate: emirate || undefined }, { enabled: false });
  const [result, setResult] = useState<'idle' | 'verified' | 'unverified' | 'unconfigured'>('idle');

  const onVerify = async () => {
    if (!address.trim()) return;
    const res = await verifyAddress.refetch();
    if (!res.data?.configured) {
      setResult('unconfigured');
      return;
    }
    setResult(res.data.verified ? 'verified' : 'unverified');
    if (res.data.latitude != null && res.data.longitude != null) onVerified(res.data.latitude, res.data.longitude);
  };

  return (
    <div className="flex items-center gap-2">
      <Button type="button" size="sm" variant="outline" onClick={onVerify} disabled={!address.trim() || verifyAddress.isFetching}>
        {verifyAddress.isFetching ? <Loader2 className="size-3.5 animate-spin" /> : null} Verify address
      </Button>
      {result === 'verified' && (
        <span className="flex items-center gap-1 text-xs text-success">
          <CheckCircle2 className="size-3.5" /> Verified
        </span>
      )}
      {result === 'unverified' && (
        <span className="flex items-center gap-1 text-xs text-text-secondary">
          <AlertCircle className="size-3.5" /> Couldn&apos;t confirm this exact address
        </span>
      )}
      {result === 'unconfigured' && <span className="text-xs text-text-secondary">Address verification isn&apos;t configured on this deployment.</span>}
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

type LicenseDocument = {
  id: string;
  businessId: string;
  ocrExtractedData: { businessName: string | null; licenseNumber: string | null; issuer: string | null; expiryDate: string | null; confidence: number | null } | null;
};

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

function LicenseUploadSection({ businessId, businessName, emirate }: { businessId: string; businessName: string; emirate: string | null }) {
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
  const [ocrResult, setOcrResult] = useState<{ fields: LicenseFieldsState; confidence: number | null } | null>(null);
  // Advanced Business Registration Form, round 2 -- bumped on every
  // successful upload so `ExtractedDataEditor` below remounts (fresh
  // `useState` seeded from the new `initialFields`) instead of trying to
  // reconcile brand-new OCR data into a component instance that may
  // still hold a user's in-progress edits from a previous document --
  // see that component's own header comment.
  const [uploadCount, setUploadCount] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Advanced Business Registration Form, round 2 -- Step 2's "manual
  // license number entry (fallback)." Independent of the upload flow
  // above -- an owner who can't/won't upload a file can still type a
  // number directly and get a real-time format check.
  const [manualNumber, setManualNumber] = useState('');
  const [debouncedManualNumber, setDebouncedManualNumber] = useState('');
  useEffect(() => {
    const id = setTimeout(() => setDebouncedManualNumber(manualNumber.trim()), 400);
    return () => clearTimeout(id);
  }, [manualNumber]);
  const manualValidation = trpc.businesses.validateLicenseNumber.useQuery(
    { number: debouncedManualNumber, emirate: (emirate as (typeof UAE_EMIRATE_VALUES)[number]) || undefined },
    { enabled: debouncedManualNumber.length >= 8 }
  );

  const handleFile = async (file: File | null) => {
    setUploadError(null);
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
      setOcrResult({
        fields: {
          businessName: fields?.businessName ?? businessName,
          licenseNumber: fields?.licenseNumber ?? '',
          issuer: fields?.issuer ?? '',
          expiryDate: fields?.expiryDate ?? '',
        },
        confidence: fields?.confidence ?? null,
      });
      setUploadCount((n) => n + 1);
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

  const [saved, setSaved] = useState(false);
  const onSaveDetails = async (fields: LicenseFieldsState) => {
    setSaveError(null);
    setSaved(false);
    try {
      await saveLicenseDetails.mutateAsync({
        businessId,
        licenseNumber: fields.licenseNumber.trim(),
        issuer: fields.issuer.trim() || undefined,
        expiryDate: fields.expiryDate.trim() || undefined,
      });
      if (fields.businessName.trim() && fields.businessName.trim() !== businessName) {
        await updateBusinessName.mutateAsync({ id: businessId, name: fields.businessName.trim() });
      }
      setSaved(true);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : t('businessRegister.errors.licenseSaveFailed'));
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

      <p className="text-xs text-text-secondary">Max file size 10MB — JPEG, PNG, or PDF.</p>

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
        className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed p-6 text-center transition-colors duration-200 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${
          dragOver ? 'border-gold bg-gold/5' : 'border-border'
        }`}
      >
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob preview, no configured image domain to optimize against
          <img src={previewUrl} alt="License preview thumbnail" className="max-h-40 rounded object-contain" />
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

      {!isUploading && hasFile && ocrResult && (
        <ExtractedDataEditor
          key={uploadCount}
          initialFields={ocrResult.fields}
          ocrConfidence={ocrResult.confidence}
          enteredBusinessName={businessName}
          selectedEmirate={emirate}
          onSave={onSaveDetails}
          saving={saveLicenseDetails.isPending}
          saved={saved}
        />
      )}
      {saveError && (
        <p role="alert" className="text-sm text-error">
          {saveError}
        </p>
      )}

      <div className="flex flex-col gap-1.5 border-t border-border pt-3">
        <Label htmlFor={`manual-license-${businessId}`}>Or enter your license number manually</Label>
        <Input
          id={`manual-license-${businessId}`}
          value={manualNumber}
          onChange={(e) => setManualNumber(e.target.value)}
          placeholder="15-digit UAE trade license number"
          inputMode="numeric"
        />
        {debouncedManualNumber.length >= 8 && manualValidation.data && (
          <div className="text-xs">
            {manualValidation.data.valid ? (
              <span className="flex items-center gap-1 text-success">
                <CheckCircle2 className="size-3.5" />
                Valid UAE license number format
                {manualValidation.data.matched && manualValidation.data.expiry_date && ` — on file, expires ${manualValidation.data.expiry_date}`}
              </span>
            ) : (
              <span className="flex items-center gap-1 text-error">
                <AlertCircle className="size-3.5" />
                {manualValidation.data.reason ?? 'Invalid format.'}
              </span>
            )}
          </div>
        )}
      </div>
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
      setCertificateFile(null);
    },
  });
  const deleteCertification = trpc.businesses.deleteCertification.useMutation({
    onSuccess: () => utils.businesses.getCertifications.invalidate({ businessId }),
  });
  const reorderCertifications = trpc.businesses.reorderCertifications.useMutation({
    onSuccess: () => utils.businesses.getCertifications.invalidate({ businessId }),
  });
  // Business Registration Steps 5-7 — Step 6's "Accreditations &
  // Certifications... upload certificate." Reuses the new
  // `uploadCertificationImage` mutation (`businesses.ts`'s own
  // `businessImageInputSchema`/`uploadBusinessContentImage`, the exact
  // pattern `uploadLogo` already established) — no new upload route.
  const uploadCertificationImage = trpc.businesses.uploadCertificationImage.useMutation();

  const [name, setName] = useState('');
  const [issuer, setIssuer] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [category, setCategory] = useState<(typeof CERTIFICATE_CATEGORY_VALUES)[number]>('other');
  const [certificateFile, setCertificateFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onAdd = async () => {
    setError(null);
    if (!name.trim()) {
      setError('Certification name is required.');
      return;
    }
    let logoUrl: string | undefined;
    if (certificateFile) {
      try {
        const dataBase64 = await fileToBase64(certificateFile);
        const result = await uploadCertificationImage.mutateAsync({
          businessId,
          file: { filename: certificateFile.name, contentType: certificateFile.type as (typeof ACCEPTED_TYPES)[number], dataBase64 },
        });
        logoUrl = result.url;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not upload certificate image.');
        return;
      }
    }
    addCertification.mutate({
      businessId,
      name: name.trim(),
      issuer: issuer.trim() || undefined,
      expiryDate: expiryDate.trim() || undefined,
      certificateCategory: category,
      logoUrl,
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
                  className="rounded text-text-secondary outline-none hover:text-gold focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-30"
                >
                  <ChevronUp className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${cert.name} down`}
                  disabled={index === rows.length - 1 || reorderCertifications.isPending}
                  onClick={() => moveRow(index, 1)}
                  className="rounded text-text-secondary outline-none hover:text-gold focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-30"
                >
                  <ChevronDown className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${cert.name}`}
                  onClick={() => deleteCertification.mutate({ id: cert.id })}
                  className="rounded text-text-secondary outline-none hover:text-error focus-visible:ring-3 focus-visible:ring-ring/50"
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
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`cert-file-${businessId}`} className="text-xs text-text-secondary">
          Certificate image (optional)
        </Label>
        <input
          id={`cert-file-${businessId}`}
          type="file"
          accept={ACCEPTED_TYPES.join(',')}
          onChange={(e) => setCertificateFile(e.target.files?.[0] ?? null)}
          className="text-xs text-text-secondary file:mr-2 file:rounded-full file:border-0 file:bg-muted file:px-2.5 file:py-1 file:text-xs file:font-medium"
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
      <Button
        type="button"
        variant="outline"
        disabled={addCertification.isPending || uploadCertificationImage.isPending}
        onClick={onAdd}
        className="w-full sm:w-auto sm:self-start"
      >
        {addCertification.isPending || uploadCertificationImage.isPending ? 'Adding...' : 'Add certification'}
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
