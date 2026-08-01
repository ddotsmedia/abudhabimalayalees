'use client';

import { useRef, useState, type DragEvent } from 'react';
import { AlertCircle, CheckCircle2, Loader2, PenLine, ShieldCheck, Trash2, UploadCloud } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BUSINESS_OWNER_DESIGNATION_VALUES } from '@/server/db/schema/enums';
import { COUNTRIES } from '@/lib/countries';
import { formatEmiratesId, maskEmiratesId, isValidEmiratesId } from '@/lib/emirates-id-validation';
import { isValidIban } from '@/lib/iban-validation';
import { SignaturePad, SignatureUploadArea } from '@/components/business-directory/SignaturePad';

const DESIGNATION_LABELS: Record<(typeof BUSINESS_OWNER_DESIGNATION_VALUES)[number], string> = {
  owner: 'Owner',
  co_owner: 'Co-owner',
  manager: 'Manager',
  director: 'Director',
  other: 'Other',
};

// A plain top-level helper (not called during render) — same
// `react-hooks/purity` reasoning `DocumentsVerificationSection.tsx`'s
// own `isPastDate` helper already established for an identical expiry
// check, reused here for the owner ID's own expiry warning.
function isPastDate(iso: string | null | undefined): boolean {
  if (!iso) return false;
  const parsed = new Date(iso);
  return !Number.isNaN(parsed.getTime()) && parsed.getTime() < Date.now();
}

function dataUrlToFile(dataUrl: string): { filename: string; contentType: 'image/jpeg' | 'image/png'; dataBase64: string } {
  const [header, base64] = dataUrl.split(',');
  const contentType = (header.match(/data:(.*);base64/)?.[1] ?? 'image/png') as 'image/jpeg' | 'image/png';
  return { filename: `signature.${contentType === 'image/jpeg' ? 'jpg' : 'png'}`, contentType, dataBase64: base64 };
}

function uploadOwnerIdWithProgress(file: File, businessId: string, onProgress: (pct: number) => void): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/businesses/upload-owner-id');
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      try {
        const body = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) resolve(body);
        else reject(new Error(body?.error ?? 'Upload failed.'));
      } catch {
        reject(new Error('Upload failed.'));
      }
    };
    xhr.onerror = () => reject(new Error('Upload failed.'));
    const form = new FormData();
    form.append('idDocument', file);
    form.append('businessId', businessId);
    xhr.send(form);
  });
}

const ID_ACCEPTED_TYPES = ['image/jpeg', 'image/png'] as const;
const MAX_ID_BYTES = 10 * 1024 * 1024;

// Business Registration Steps 5-7 — Step 5 "Business Owner & Authorized
// Person." Same settings-card-section pattern as `LocationsManager`/
// `OperatingHoursEditor`/`DocumentsVerificationSection` from Steps 3-4 —
// rendered inline in the existing per-business stack in
// `business-register-form.tsx`, not a new wizard step. See BLOCKERS.md
// #237 for the full non-wizard reconciliation.
export function OwnerAuthorizedPersonSection({
  businessId,
  businessPhone,
  businessWhatsapp,
  businessEmail,
}: {
  businessId: string;
  businessPhone: string | null;
  businessWhatsapp: string | null;
  businessEmail: string | null;
}) {
  const utils = trpc.useUtils();
  const { data: owner, isLoading } = trpc.businesses.getOwnerInfo.useQuery({ businessId });

  const upsert = trpc.businesses.upsertOwnerInfo.useMutation({
    onSuccess: () => utils.businesses.getOwnerInfo.invalidate({ businessId }),
  });
  const confirmIdData = trpc.businesses.confirmOwnerIdData.useMutation({
    onSuccess: () => utils.businesses.getOwnerInfo.invalidate({ businessId }),
  });
  const saveSignature = trpc.businesses.saveSignature.useMutation({
    onSuccess: () => utils.businesses.getOwnerInfo.invalidate({ businessId }),
  });
  const removeSignature = trpc.businesses.removeSignature.useMutation({
    onSuccess: () => utils.businesses.getOwnerInfo.invalidate({ businessId }),
  });

  const [fullName, setFullName] = useState('');
  const [nationality, setNationality] = useState('');
  const [emiratesId, setEmiratesId] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [designation, setDesignation] = useState<(typeof BUSINESS_OWNER_DESIGNATION_VALUES)[number]>('owner');
  const [contactPhone, setContactPhone] = useState('');
  const [contactMobile, setContactMobile] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankAccountHolderName, setBankAccountHolderName] = useState('');
  const [bankIban, setBankIban] = useState('');
  const [seededFromOwner, setSeededFromOwner] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Seed local form state from the fetched row exactly once (avoids
  // clobbering in-progress edits on every background refetch) — same
  // "track the last-seen value, adjust state directly in the render
  // body when it differs" pattern `DraftSaveIndicator` already
  // established elsewhere in this file, applied here to a one-shot seed
  // instead of a resync.
  if (owner !== undefined && !seededFromOwner) {
    setSeededFromOwner(true);
    if (owner) {
      setFullName(owner.fullName ?? '');
      setNationality(owner.nationality ?? '');
      setEmiratesId(owner.emiratesId ?? '');
      setDateOfBirth(owner.dateOfBirth ? new Date(owner.dateOfBirth).toISOString().slice(0, 10) : '');
      setDesignation(owner.designation);
      setContactPhone(owner.contactPhone ?? businessPhone ?? '');
      setContactMobile(owner.contactMobile ?? businessWhatsapp ?? '');
      setContactEmail(owner.contactEmail ?? businessEmail ?? '');
      setBankName(owner.bankName ?? '');
      setBankAccountHolderName(owner.bankAccountHolderName ?? '');
    } else {
      setContactPhone(businessPhone ?? '');
      setContactMobile(businessWhatsapp ?? '');
      setContactEmail(businessEmail ?? '');
    }
  }

  const onSave = () => {
    setFormError(null);
    setSaved(false);
    const formattedEmiratesId = emiratesId.trim() ? formatEmiratesId(emiratesId.trim()) : '';
    if (formattedEmiratesId && !isValidEmiratesId(formattedEmiratesId)) {
      setFormError('Enter a valid Emirates ID — 784-YYYY-NNNNNNN-N.');
      return;
    }
    if (bankIban.trim() && !isValidIban(bankIban.trim())) {
      setFormError('Enter a valid IBAN.');
      return;
    }
    upsert.mutate(
      {
        businessId,
        fullName: fullName.trim() || undefined,
        nationality: nationality || undefined,
        emiratesId: formattedEmiratesId || undefined,
        dateOfBirth: dateOfBirth || undefined,
        designation,
        contactPhone: contactPhone.trim() || undefined,
        contactMobile: contactMobile.trim() || undefined,
        contactEmail: contactEmail.trim() || undefined,
        bankName: bankName.trim() || undefined,
        bankAccountNumber: bankAccountNumber.trim() || undefined,
        bankAccountHolderName: bankAccountHolderName.trim() || undefined,
        bankIban: bankIban.trim() || undefined,
      },
      { onSuccess: () => setSaved(true), onError: (err) => setFormError(err.message) }
    );
  };

  if (isLoading) return null;

  return (
    <div className="flex flex-col gap-4 border-t border-border pt-4" id={`owner-section-${businessId}`}>
      <p className="text-sm font-medium text-foreground">Business Owner &amp; Authorized Person</p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`owner-name-${businessId}`}>Full name</Label>
          <Input id={`owner-name-${businessId}`} value={fullName} onChange={(e) => { setFullName(e.target.value); setSaved(false); }} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`owner-nationality-${businessId}`}>Nationality</Label>
          <Select value={nationality || undefined} onValueChange={(v) => { if (v) setNationality(v); setSaved(false); }}>
            <SelectTrigger id={`owner-nationality-${businessId}`} className="w-full">
              <SelectValue placeholder="Select nationality" />
            </SelectTrigger>
            <SelectContent>
              {COUNTRIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`owner-eid-${businessId}`}>Emirates ID number</Label>
          <Input
            id={`owner-eid-${businessId}`}
            value={emiratesId}
            onChange={(e) => { setEmiratesId(e.target.value); setSaved(false); }}
            onBlur={() => setEmiratesId((v) => (v.trim() ? formatEmiratesId(v.trim()) : v))}
            placeholder="784-YYYY-NNNNNNN-N"
          />
          {owner?.emiratesId && emiratesId === owner.emiratesId && <p className="text-xs text-text-secondary">On file: {maskEmiratesId(owner.emiratesId)}</p>}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`owner-dob-${businessId}`}>Date of birth</Label>
          <Input id={`owner-dob-${businessId}`} type="date" value={dateOfBirth} onChange={(e) => { setDateOfBirth(e.target.value); setSaved(false); }} />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label htmlFor={`owner-designation-${businessId}`}>Designation</Label>
          <Select value={designation} onValueChange={(v) => { if (v) setDesignation(v as typeof designation); setSaved(false); }}>
            <SelectTrigger id={`owner-designation-${businessId}`} className="w-full sm:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {BUSINESS_OWNER_DESIGNATION_VALUES.map((d) => (
                <SelectItem key={d} value={d}>
                  {DESIGNATION_LABELS[d]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <OwnerIdUpload businessId={businessId} owner={owner ?? null} confirmIdData={confirmIdData} />

      <div>
        <p className="mb-2 text-sm font-medium text-foreground">Contact information</p>
        <p className="mb-2 text-xs text-text-secondary">Pre-filled from the business&apos;s own contact details above — change any field if this person should be reached differently.</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`owner-contact-phone-${businessId}`}>Business phone</Label>
            <Input id={`owner-contact-phone-${businessId}`} type="tel" value={contactPhone} onChange={(e) => { setContactPhone(e.target.value); setSaved(false); }} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`owner-contact-mobile-${businessId}`}>Mobile number</Label>
            <Input id={`owner-contact-mobile-${businessId}`} type="tel" value={contactMobile} onChange={(e) => { setContactMobile(e.target.value); setSaved(false); }} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`owner-contact-email-${businessId}`}>Email</Label>
            <Input id={`owner-contact-email-${businessId}`} type="email" value={contactEmail} onChange={(e) => { setContactEmail(e.target.value); setSaved(false); }} />
          </div>
        </div>
      </div>

      <SignatureSection businessId={businessId} owner={owner ?? null} saveSignature={saveSignature} removeSignature={removeSignature} />

      <div>
        <p className="mb-2 text-sm font-medium text-foreground">Bank account details (optional)</p>
        <p className="mb-2 flex items-center gap-1.5 text-xs text-amber-600">
          <AlertCircle className="size-3.5 shrink-0" />
          For verification only — never shared publicly, encrypted at rest.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`owner-bank-name-${businessId}`}>Bank name</Label>
            <Input id={`owner-bank-name-${businessId}`} value={bankName} onChange={(e) => { setBankName(e.target.value); setSaved(false); }} placeholder="e.g. Emirates NBD" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`owner-bank-holder-${businessId}`}>Account holder name</Label>
            <Input id={`owner-bank-holder-${businessId}`} value={bankAccountHolderName} onChange={(e) => { setBankAccountHolderName(e.target.value); setSaved(false); }} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`owner-bank-account-${businessId}`}>Account number</Label>
            <Input
              id={`owner-bank-account-${businessId}`}
              value={bankAccountNumber}
              onChange={(e) => { setBankAccountNumber(e.target.value); setSaved(false); }}
              placeholder={owner?.bankAccountNumberSet ? `On file — ending ${owner.bankAccountNumberLast4}` : 'Account number'}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`owner-bank-iban-${businessId}`}>IBAN</Label>
            <Input
              id={`owner-bank-iban-${businessId}`}
              value={bankIban}
              onChange={(e) => { setBankIban(e.target.value); setSaved(false); }}
              placeholder={owner?.bankIbanSet ? `On file — •••• ${owner.bankIbanLast4}` : 'AE...'}
            />
          </div>
        </div>
      </div>

      {formError && (
        <p role="alert" className="text-sm text-error">
          {formError}
        </p>
      )}
      {saved && !formError && (
        <p aria-live="polite" className="text-xs text-success">
          Saved.
        </p>
      )}
      <Button type="button" disabled={upsert.isPending} onClick={onSave} className="w-full bg-gold text-foreground hover:bg-gold/85 sm:w-auto sm:self-start">
        {upsert.isPending ? 'Saving...' : 'Save owner information'}
      </Button>
    </div>
  );
}

type OwnerRow = {
  idDocumentUrl: string | null;
  idOcrExtractedData: { fullName: string | null; idNumber: string | null; nationality: string | null; dateOfBirth: string | null; expiryDate: string | null; confidence: number | null } | null;
  idOwnerConfirmed: boolean;
} | null;

function OwnerIdUpload({ businessId, owner, confirmIdData }: { businessId: string; owner: OwnerRow; confirmIdData: ReturnType<typeof trpc.businesses.confirmOwnerIdData.useMutation> }) {
  const utils = trpc.useUtils();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFile = async (file: File | null) => {
    setUploadError(null);
    if (!file) return;
    if (!(ID_ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
      setUploadError('Only JPEG or PNG files are supported.');
      return;
    }
    if (file.size > MAX_ID_BYTES) {
      setUploadError('File must be 10MB or smaller.');
      return;
    }
    setIsUploading(true);
    setUploadProgress(0);
    try {
      await uploadOwnerIdWithProgress(file, businessId, setUploadProgress);
      await utils.businesses.getOwnerInfo.invalidate({ businessId });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setIsUploading(false);
    }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files?.[0] ?? null);
  };

  const expired = isPastDate(owner?.idOcrExtractedData?.expiryDate);

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium text-foreground">ID document</p>

      {!owner?.idDocumentUrl && (
        <div
          role="button"
          tabIndex={0}
          aria-label="Upload ID document"
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border-2 border-dashed p-4 text-center outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${dragOver ? 'border-gold bg-gold/5' : 'border-border'}`}
        >
          <UploadCloud className="size-6 text-text-secondary" strokeWidth={1.5} />
          <p className="text-xs text-text-secondary">Drag &amp; drop or click — JPEG or PNG, max 10MB</p>
          <input ref={fileInputRef} type="file" accept={ID_ACCEPTED_TYPES.join(',')} className="hidden" onChange={(e) => handleFile(e.target.files?.[0] ?? null)} />
        </div>
      )}

      {isUploading && (
        <div className="flex flex-col gap-1">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-gold transition-all duration-150" style={{ width: `${uploadProgress}%` }} />
          </div>
          <p aria-live="polite" className="flex items-center gap-1.5 text-xs text-text-secondary">
            <Loader2 className="size-3.5 animate-spin" />
            {uploadProgress < 100 ? `Uploading ${uploadProgress}%` : 'Processing…'}
          </p>
        </div>
      )}

      {uploadError && (
        <p role="alert" className="text-xs text-error">
          {uploadError}
        </p>
      )}

      {owner?.idDocumentUrl && !isUploading && (
        <div className="flex flex-col gap-2 rounded-lg bg-muted/30 p-3 text-sm">
          {owner.idOcrExtractedData && (owner.idOcrExtractedData.fullName || owner.idOcrExtractedData.idNumber) ? (
            <div className="grid gap-1 text-xs">
              {owner.idOcrExtractedData.fullName && <p>Name: {owner.idOcrExtractedData.fullName}</p>}
              {owner.idOcrExtractedData.idNumber && <p>ID number: {owner.idOcrExtractedData.idNumber}</p>}
              {owner.idOcrExtractedData.nationality && <p>Nationality: {owner.idOcrExtractedData.nationality}</p>}
              {owner.idOcrExtractedData.dateOfBirth && <p>Date of birth: {owner.idOcrExtractedData.dateOfBirth}</p>}
              {owner.idOcrExtractedData.expiryDate && (
                <p className={expired ? 'text-error' : 'text-success'}>
                  {expired ? '⚠️' : '✅'} {expired ? `ID expires ${owner.idOcrExtractedData.expiryDate}` : `ID verified — valid as of ${owner.idOcrExtractedData.expiryDate}`}
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-text-secondary">No data could be automatically extracted — enter your details manually above.</p>
          )}

          {!owner.idOwnerConfirmed ? (
            <label className="flex items-center gap-2 text-xs text-foreground">
              <Checkbox checked={owner.idOwnerConfirmed} onCheckedChange={() => confirmIdData.mutate({ businessId })} />
              I confirm this data is correct
            </label>
          ) : (
            <p className="flex items-center gap-1 text-xs text-success">
              <CheckCircle2 className="size-3.5" /> Confirmed
            </p>
          )}

          <Button type="button" size="sm" variant="outline" className="w-fit gap-1.5" onClick={() => fileInputRef.current?.click()}>
            <ShieldCheck className="size-3.5" /> Replace file
          </Button>
          <input ref={fileInputRef} type="file" accept={ID_ACCEPTED_TYPES.join(',')} className="hidden" onChange={(e) => handleFile(e.target.files?.[0] ?? null)} />
        </div>
      )}
    </div>
  );
}

function SignatureSection({
  businessId,
  owner,
  saveSignature,
  removeSignature,
}: {
  businessId: string;
  owner: { signatureUrl: string | null; signatureSource: string | null } | null;
  saveSignature: ReturnType<typeof trpc.businesses.saveSignature.useMutation>;
  removeSignature: ReturnType<typeof trpc.businesses.removeSignature.useMutation>;
}) {
  const [mode, setMode] = useState<'draw' | 'upload'>('draw');

  const onSave = (dataUrl: string, source: 'drawn' | 'uploaded') => {
    saveSignature.mutate({ businessId, source, file: dataUrlToFile(dataUrl) });
  };

  return (
    <div>
      <p className="mb-2 text-sm font-medium text-foreground">Signature</p>

      {owner?.signatureUrl ? (
        <div className="flex flex-col items-start gap-2 rounded-lg bg-muted/30 p-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- local-storage upload, no configured image domain to optimize against */}
          <img src={owner.signatureUrl} alt="Saved signature" className="max-h-20 object-contain" />
          <p className="text-xs text-text-secondary">{owner.signatureSource === 'drawn' ? 'Drawn signature' : 'Uploaded signature'}</p>
          <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={() => removeSignature.mutate({ businessId })} disabled={removeSignature.isPending}>
            <Trash2 className="size-3.5" /> Remove &amp; re-add
          </Button>
        </div>
      ) : (
        <>
          <div className="mb-2 flex gap-1.5">
            <Button type="button" size="sm" variant={mode === 'draw' ? 'default' : 'outline'} className={mode === 'draw' ? 'gap-1.5 bg-gold text-foreground hover:bg-gold/85' : 'gap-1.5'} onClick={() => setMode('draw')}>
              <PenLine className="size-3.5" /> Draw
            </Button>
            <Button type="button" size="sm" variant={mode === 'upload' ? 'default' : 'outline'} className={mode === 'upload' ? 'gap-1.5 bg-gold text-foreground hover:bg-gold/85' : 'gap-1.5'} onClick={() => setMode('upload')}>
              <UploadCloud className="size-3.5" /> Upload
            </Button>
          </div>
          {mode === 'draw' ? (
            <SignaturePad onSave={(dataUrl) => onSave(dataUrl, 'drawn')} isSaving={saveSignature.isPending} />
          ) : (
            <SignatureUploadArea onSave={(dataUrl) => onSave(dataUrl, 'uploaded')} isSaving={saveSignature.isPending} />
          )}
        </>
      )}
    </div>
  );
}
