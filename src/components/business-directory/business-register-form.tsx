'use client';

import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2, UploadCloud } from 'lucide-react';
import HCaptcha from '@hcaptcha/react-hcaptcha';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BUSINESS_CATEGORY_VALUES, SUPPLIER_TYPE_VALUES } from '@/server/db/schema/enums';
import { Checkbox } from '@/components/ui/checkbox';
import {
  SUPPLIER_TYPE_ICONS,
  SUPPLIER_TYPE_LABELS,
  SUPPLIER_TYPE_DESCRIPTIONS,
} from '@/components/business-directory/supplier-type-badges';
import { CoverImageSection } from '@/components/profile/cover-image-section';
import { BusinessVideoUpload } from '@/components/business-directory/business-video-upload';
import { PlacesAutocompleteInput } from '@/components/ui/places-autocomplete-input';
import { useTranslations } from '@/lib/i18n/context';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png'] as const;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

// Registration Phase 8.4 task 3 — same "inert until the user provisions
// a real hCaptcha site" posture as register-form.tsx.
const HCAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY;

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
  businessHours: string | null;
  supplierTypes: string[];
  coverImageUrl: string | null;
  coverImageAttribution: string | null;
  videoUrl: string | null;
  videoTitle: string | null;
  videoDescription: string | null;
  videoThumbnailUrl: string | null;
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
  const [category, setCategory] = useState<(typeof BUSINESS_CATEGORY_VALUES)[number]>('other');
  const [description, setDescription] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [area, setArea] = useState('');
  const [placeLatitude, setPlaceLatitude] = useState<number | null>(null);
  const [placeLongitude, setPlaceLongitude] = useState<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  // Registration Phase 8.4 — same "remount via key bump instead of a ref"
  // reasoning as register-form.tsx, to avoid this repo's eslint-hooks
  // `react-hooks/refs` flagging a ref read inside an async submit
  // handler.
  const [captchaKey, setCaptchaKey] = useState(0);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (name.trim().length < 1) {
      setFormError(t('businessRegister.errors.nameRequired'));
      return;
    }
    try {
      await registerBusiness.mutateAsync({
        name: name.trim(),
        category,
        description: description.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        area: area.trim() || undefined,
        latitude: placeLatitude ?? undefined,
        longitude: placeLongitude ?? undefined,
        captchaToken: captchaToken ?? undefined,
      });
      setName('');
      setDescription('');
      setPhone('');
      setEmail('');
      setArea('');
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
          <CoverImageSection
            target={{ type: 'business', businessId: business.id }}
            coverImageUrl={business.coverImageUrl}
            coverImageAttribution={business.coverImageAttribution}
            onSaved={() => utils.businesses.getMyBusinesses.invalidate()}
          />
          <VerificationStatusBanner businessId={business.id} />
          <BusinessHoursEditor businessId={business.id} businessHours={business.businessHours} />
          <BusinessVideoUpload
            businessId={business.id}
            videoUrl={business.videoUrl}
            videoTitle={business.videoTitle}
            videoDescription={business.videoDescription}
            videoThumbnailUrl={business.videoThumbnailUrl}
            onSaved={() => utils.businesses.getMyBusinesses.invalidate()}
          />
          <LicenseUploadSection businessId={business.id} businessName={business.name} />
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

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bizName">{t('businessRegister.businessName')}</Label>
            <Input id="bizName" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bizCategory">{t('businessRegister.category')}</Label>
            <Select value={category} onValueChange={(v) => setCategory(v as typeof category)}>
              <SelectTrigger id="bizCategory" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BUSINESS_CATEGORY_VALUES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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

type LicenseRow = { id: string; licenseNumber: string; issuer: string | null; expiryDate: Date | null; isVerified: boolean };

function LicenseUploadSection({ businessId, businessName }: { businessId: string; businessName: string }) {
  const { t } = useTranslations();
  const utils = trpc.useUtils();
  const licenses = trpc.businesses.getLicenses.useQuery({ businessId });
  const uploadLicense = trpc.businesses.uploadLicense.useMutation();
  const saveLicenseDetails = trpc.businesses.saveLicenseDetails.useMutation({
    onSuccess: () => utils.businesses.getLicenses.invalidate({ businessId }),
  });
  const updateBusinessName = trpc.businesses.updateMyBusiness.useMutation({
    onSuccess: () => utils.businesses.getMyBusinesses.invalidate(),
  });

  const [dragOver, setDragOver] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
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
    if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
      setUploadError(t('businessRegister.errors.licenseType'));
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError(t('businessRegister.errors.licenseSize'));
      return;
    }
    setPreviewUrl(URL.createObjectURL(file));
    try {
      const dataBase64 = await fileToBase64(file);
      const document = await uploadLicense.mutateAsync({
        businessId,
        file: { filename: file.name, contentType: file.type as (typeof ACCEPTED_TYPES)[number], dataBase64 },
      });
      const fields = document.ocrExtractedData;
      setExtractedName(fields?.businessName ?? businessName);
      setLicenseNumber(fields?.licenseNumber ?? '');
      setIssuer(fields?.issuer ?? '');
      setExpiryDate(fields?.expiryDate ?? '');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : t('businessRegister.errors.licenseProcessFailed'));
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
  const isExtracting = uploadLicense.isPending;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium text-foreground">{t('businessRegister.tradeLicense')}</p>

      {latestLicense && !previewUrl && (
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
        ) : (
          <UploadCloud className="size-8 text-text-secondary" strokeWidth={1.5} />
        )}
        <p className="text-sm text-text-secondary">{t('businessRegister.licenseDropHint')}</p>
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_TYPES.join(',')}
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
        />
      </div>
      {uploadError && (
        <p role="alert" className="text-sm text-error">
          {uploadError}
        </p>
      )}

      {isExtracting && (
        <p aria-live="polite" className="flex items-center gap-1.5 text-sm text-text-secondary">
          <Loader2 className="size-4 animate-spin" />
          {t('businessRegister.licenseReading')}
        </p>
      )}

      {!isExtracting && previewUrl && (
        <div className="flex flex-col gap-3 rounded-lg bg-muted/40 p-4">
          <p className="text-xs text-text-secondary">Confirm or correct what we read off your license:</p>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="extractedName">Business name</Label>
            <Input id="extractedName" value={extractedName} onChange={(e) => setExtractedName(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="licenseNumber">License number</Label>
            <Input id="licenseNumber" value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="issuer">Issuing authority</Label>
              <Input id="issuer" value={issuer} onChange={(e) => setIssuer(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="expiryDate">Expiry date</Label>
              <Input id="expiryDate" type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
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
