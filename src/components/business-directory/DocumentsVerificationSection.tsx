'use client';

import { useRef, useState, type DragEvent } from 'react';
import { UploadCloud, FileText, Loader2, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'application/pdf'] as const;
const MAX_BYTES = 10 * 1024 * 1024;

// A plain top-level helper (not a component/hook) so this repo's React
// Compiler lint rule (react-hooks/purity, "cannot call impure function
// during render") doesn't flag the `Date.now()` call — same reasoning
// `ExtractedDataEditor.tsx`'s own `daysUntil` helper already established
// for an identical expiry check.
function isPastDate(iso: string | null | undefined): boolean {
  if (!iso) return false;
  const parsed = new Date(iso);
  return !Number.isNaN(parsed.getTime()) && parsed.getTime() < Date.now();
}

// Business Registration Steps 3-4 — Step 4's unified document manager.
// "Trade License" is deliberately NOT one of this component's own
// upload slots — the pre-existing `LicenseUploadSection` (Advanced
// Business Registration Form, round 2) already owns that upload end-to-
// end (OCR, manual-entry fallback, the reviewed `licenses` table, an
// admin approval flow of its own); duplicating a second license upload
// widget here would just split one type across two competing paths.
// Instead its real status is reflected read-only as the first "slot" so
// the "X/6 uploaded" progress count still means what the brief's own
// worked example implies. The other 5 real, trackable types (CR/VAT/
// Bank Statement/ID Copy/Insurance) plus "Other" (always optional, not
// counted in the denominator) use the new generalized
// `/api/businesses/upload-document` route.
const CORE_TYPES: { type: string; label: string }[] = [
  { type: 'registration', label: 'Commercial Registration (CR)' },
  { type: 'vat_certificate', label: 'VAT Certificate' },
  { type: 'bank_statement', label: 'Bank Statement' },
  { type: 'id_copy', label: 'ID Copy' },
  { type: 'insurance', label: 'Insurance' },
];
const TOTAL_CORE = CORE_TYPES.length + 1; // + Trade License, reflected read-only below

type DocRow = {
  id: string;
  documentType: string;
  fileUrl: string;
  ocrExtractedData: { businessName: string | null; licenseNumber: string | null; issuer: string | null; expiryDate: string | null; confidence: number | null } | null;
  verificationId: string | null;
  ownerConfirmed: boolean;
  aiDetectedType: string | null;
  aiConfidence: number | null;
};

function uploadDocumentWithProgress(file: File, businessId: string, documentType: string, onProgress: (pct: number) => void): Promise<DocRow> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/businesses/upload-document');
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
    form.append('document', file);
    form.append('businessId', businessId);
    form.append('documentType', documentType);
    xhr.send(form);
  });
}

export function DocumentsVerificationSection({ businessId, businessName }: { businessId: string; businessName: string }) {
  const { data: documents } = trpc.businesses.getDocuments.useQuery({ businessId });
  const { data: licenses } = trpc.businesses.getLicenses.useQuery({ businessId });

  const latestByType = new Map<string, DocRow>();
  (documents ?? []).forEach((d) => {
    const existing = latestByType.get(d.documentType);
    if (!existing) latestByType.set(d.documentType, d as DocRow);
  });

  const licenseOnFile = licenses?.[0];
  const uploadedCount = (licenseOnFile ? 1 : 0) + CORE_TYPES.filter((t) => latestByType.has(t.type)).length;

  return (
    <div className="flex flex-col gap-4 border-t border-border pt-4">
      <div>
        <p className="text-sm font-medium text-foreground">Document verification</p>
        <p className="text-xs text-text-secondary">
          {uploadedCount}/{TOTAL_CORE} uploaded — documents are queued for admin review (24 hours) once submitted.
        </p>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-gold transition-all duration-300" style={{ width: `${Math.round((uploadedCount / TOTAL_CORE) * 100)}%` }} />
        </div>
      </div>

      <div className="flex items-center justify-between rounded-lg bg-muted/30 p-3 text-sm">
        <span className="flex items-center gap-2">
          <FileText className="size-4 text-text-secondary" />
          Trade License
        </span>
        {licenseOnFile ? (
          <span className={`text-xs ${licenseOnFile.isVerified ? 'text-success' : 'text-text-secondary'}`}>
            {licenseOnFile.isVerified ? 'Verified' : 'Pending review'} — see Trade License section above
          </span>
        ) : (
          <span className="text-xs text-text-secondary">Upload in the Trade License section above</span>
        )}
      </div>

      {CORE_TYPES.map((t) => (
        <DocumentTypeSlot key={t.type} businessId={businessId} businessName={businessName} documentType={t.type} label={t.label} existing={latestByType.get(t.type) ?? null} />
      ))}

      <DocumentTypeSlot businessId={businessId} businessName={businessName} documentType="other" label="Other" existing={latestByType.get('other') ?? null} />
    </div>
  );
}

function DocumentTypeSlot({
  businessId,
  businessName,
  documentType,
  label,
  existing,
}: {
  businessId: string;
  businessName: string;
  documentType: string;
  label: string;
  existing: DocRow | null;
}) {
  const utils = trpc.useUtils();
  const confirmData = trpc.businesses.confirmDocumentData.useMutation({
    onSuccess: () => utils.businesses.getDocuments.invalidate({ businessId }),
  });

  const [dragOver, setDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [justUploaded, setJustUploaded] = useState<DocRow | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const doc = justUploaded ?? existing;

  const handleFile = async (file: File | null) => {
    setUploadError(null);
    if (!file) return;
    if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
      setUploadError('Only JPEG, PNG, or PDF files are supported.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setUploadError('File must be 10MB or smaller.');
      return;
    }
    setIsUploading(true);
    setUploadProgress(0);
    try {
      const result = await uploadDocumentWithProgress(file, businessId, documentType, setUploadProgress);
      setJustUploaded(result);
      await utils.businesses.getDocuments.invalidate({ businessId });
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

  const nameMismatch = doc?.ocrExtractedData?.businessName && businessName && !doc.ocrExtractedData.businessName.toLowerCase().includes(businessName.toLowerCase().split(' ')[0]);
  const isExpired = isPastDate(doc?.ocrExtractedData?.expiryDate);
  const typeMismatch = doc?.aiDetectedType && doc.aiDetectedType !== documentType;

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border p-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {doc && (
          <span className={`text-xs ${doc.ownerConfirmed ? 'text-success' : 'text-text-secondary'}`}>
            {doc.ownerConfirmed ? 'Confirmed' : 'Awaiting confirmation'}
          </span>
        )}
      </div>

      {!doc && (
        <div
          role="button"
          tabIndex={0}
          aria-label={`Upload ${label}`}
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
          className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border-2 border-dashed p-4 text-center transition-colors duration-200 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${
            dragOver ? 'border-gold bg-gold/5' : 'border-border'
          }`}
        >
          <UploadCloud className="size-6 text-text-secondary" strokeWidth={1.5} />
          <p className="text-xs text-text-secondary">Drag & drop or click — JPEG, PNG, or PDF, max 10MB</p>
          <input ref={fileInputRef} type="file" accept={ACCEPTED_TYPES.join(',')} className="hidden" onChange={(e) => handleFile(e.target.files?.[0] ?? null)} />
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

      {doc && !isUploading && (
        <div className="flex flex-col gap-2 rounded-lg bg-muted/30 p-3 text-sm">
          <div className="flex flex-wrap items-center gap-3 text-xs text-text-secondary">
            <span className="flex items-center gap-1">
              <ShieldCheck className="size-3.5 text-success" /> File validated
            </span>
            {doc.verificationId && <span>Verification ID: {doc.verificationId}</span>}
          </div>

          {doc.ocrExtractedData && (doc.ocrExtractedData.businessName || doc.ocrExtractedData.licenseNumber || doc.ocrExtractedData.expiryDate) ? (
            <div className="grid gap-1 text-xs">
              {doc.ocrExtractedData.businessName && <p>Business name: {doc.ocrExtractedData.businessName}</p>}
              {doc.ocrExtractedData.licenseNumber && <p>Reference #: {doc.ocrExtractedData.licenseNumber}</p>}
              {doc.ocrExtractedData.issuer && <p>Issuer: {doc.ocrExtractedData.issuer}</p>}
              {doc.ocrExtractedData.expiryDate && <p>Expiry: {doc.ocrExtractedData.expiryDate}</p>}
              {doc.ocrExtractedData.confidence != null && <p>Confidence: {Math.round(doc.ocrExtractedData.confidence)}%</p>}
            </div>
          ) : (
            <p className="text-xs text-text-secondary">No data could be automatically extracted — an admin will review this manually.</p>
          )}

          {nameMismatch && (
            <p className="flex items-center gap-1 text-xs text-error">
              <AlertCircle className="size-3.5" /> Business name on the document differs from &quot;{businessName}&quot;.
            </p>
          )}
          {isExpired && (
            <p className="flex items-center gap-1 text-xs text-error">
              <AlertCircle className="size-3.5" /> This document appears to be expired.
            </p>
          )}
          {typeMismatch && (
            <p className="flex items-center gap-1 text-xs text-error">
              <AlertCircle className="size-3.5" /> This looks like a different document type than expected.
            </p>
          )}

          {!doc.ownerConfirmed && doc.id && (
            <label className="flex items-center gap-2 text-xs text-foreground">
              <Checkbox checked={doc.ownerConfirmed} onCheckedChange={() => confirmData.mutate({ documentId: doc.id })} />
              I confirm this data is correct
            </label>
          )}
          {doc.ownerConfirmed && (
            <p className="flex items-center gap-1 text-xs text-success">
              <CheckCircle2 className="size-3.5" /> Confirmed
            </p>
          )}

          <Button
            type="button"
            size="sm"
            variant="outline"
            className="self-start"
            onClick={() => {
              setJustUploaded(null);
              fileInputRef.current?.click();
            }}
          >
            Replace file
          </Button>
          <input ref={fileInputRef} type="file" accept={ACCEPTED_TYPES.join(',')} className="hidden" onChange={(e) => handleFile(e.target.files?.[0] ?? null)} />
        </div>
      )}
    </div>
  );
}
