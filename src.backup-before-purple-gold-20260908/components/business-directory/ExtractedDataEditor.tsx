'use client';

import { useState } from 'react';
import { AlertTriangle, Award, CheckCircle2, FileText, Store } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { LicenseOCRDisplay, type OcrFieldConfidence, type OcrFieldItem } from '@/components/business-directory/LicenseOCRDisplay';
import { getExpiryStatus } from '@/lib/date-utils';

export type LicenseFieldsState = { businessName: string; licenseNumber: string; issuer: string; expiryDate: string };

const SIX_MONTHS_DAYS = 182;

// Top 5 Priority Technologies session -- the actual "expired / N days
// until expiry" math (was this file's own hand-rolled `daysUntil`) now
// lives once, shared, in `getExpiryStatus` (src/lib/date-utils.ts).
// This file keeps its own richer presentation on top (month-rounding,
// the specific "please upload/renew" copy below) rather than the
// shared util's own generic label.
function formatMonthsOrDays(days: number): string {
  if (days < 30) return `${days} day${days === 1 ? '' : 's'}`;
  const months = Math.round(days / 30);
  return `${months} month${months === 1 ? '' : 's'}`;
}

function confidenceFor(initialValue: string, currentValue: string, ocrConfidence: number | null): OcrFieldConfidence | null {
  if (currentValue !== initialValue) return 'manual';
  if (!initialValue) return null;
  // No OCR confidence number for this document (the PDF real-text-layer
  // path — see ocr.ts's own comment) but a value WAS extracted: that's
  // exact text extraction, not probabilistic recognition, so it reads
  // as high confidence rather than "manual."
  if (ocrConfidence == null) return 'high';
  if (ocrConfidence >= 80) return 'high';
  if (ocrConfidence >= 50) return 'medium';
  return 'low';
}

// Advanced Business Registration Form, round 2 — Step 2's "click a
// field to edit inline, 'Save changes,' 'I confirm this data is
// correct' checkbox," plus the mismatch-warning list (OCR name != typed
// name, expired, expiring within 6 months, license location !=
// selected emirate). Owns the editable-fields state and mismatch
// computation; `LicenseOCRDisplay` above is purely presentational.
// Remounted by the parent via a `key` bump on every new upload (see
// `business-register-form.tsx`) rather than resyncing `initialFields`
// via a `useEffect`, so a genuinely new document's fields don't fight
// this component's own in-progress edits — same "key remount for a
// discrete new-data event" pattern this codebase already prefers over
// an effect-driven resync where one applies.
export function ExtractedDataEditor({
  initialFields,
  ocrConfidence,
  enteredBusinessName,
  selectedEmirate,
  onSave,
  saving,
  saved,
}: {
  initialFields: LicenseFieldsState;
  ocrConfidence: number | null;
  enteredBusinessName: string;
  selectedEmirate: string | null;
  onSave: (fields: LicenseFieldsState) => void;
  saving: boolean;
  saved: boolean;
}) {
  const [fields, setFields] = useState<LicenseFieldsState>(initialFields);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const setField = (key: string, value: string) => setFields((prev) => ({ ...prev, [key]: value }));

  const ocrFields: OcrFieldItem[] = [
    { key: 'businessName', label: 'Business name', value: fields.businessName, icon: Store, confidence: confidenceFor(initialFields.businessName, fields.businessName, ocrConfidence) },
    { key: 'licenseNumber', label: 'License number', value: fields.licenseNumber, icon: FileText, confidence: confidenceFor(initialFields.licenseNumber, fields.licenseNumber, ocrConfidence) },
    { key: 'issuer', label: 'Issuing authority', value: fields.issuer, icon: Award, confidence: confidenceFor(initialFields.issuer, fields.issuer, ocrConfidence) },
    { key: 'expiryDate', label: 'Expiry date', value: fields.expiryDate, icon: CheckCircle2, confidence: confidenceFor(initialFields.expiryDate, fields.expiryDate, ocrConfidence), type: 'date' },
  ];

  const nameMismatch =
    fields.businessName.trim().length > 0 &&
    enteredBusinessName.trim().length > 0 &&
    fields.businessName.trim().toLowerCase() !== enteredBusinessName.trim().toLowerCase();

  const expiryStatus = fields.expiryDate ? getExpiryStatus(fields.expiryDate, SIX_MONTHS_DAYS) : null;
  const remainingDays = expiryStatus?.daysRemaining ?? null;
  const expired = expiryStatus?.status === 'expired';
  const expiringSoon = expiryStatus?.status === 'expiring-soon';

  // Best-effort heuristic (see this component's own header comment) —
  // this app has no structured per-license "issuing emirate" field to
  // compare against, only the free-text `issuer` OCR/manual field, so a
  // real UAE license whose issuer text happens not to spell out the
  // emirate name at all (a real, common case) can't be distinguished
  // from a genuine mismatch here; flagged as a warning to double-check,
  // not a hard block.
  const locationMismatch =
    !!selectedEmirate && fields.issuer.trim().length > 0 && !fields.issuer.toLowerCase().includes(selectedEmirate.toLowerCase());

  const canSave = confirmed && fields.licenseNumber.trim().length > 0;

  return (
    <div className="flex flex-col gap-3 rounded-lg bg-muted/40 p-4">
      <p className="text-xs text-text-secondary">Review the extracted details below — tap any field to correct it.</p>

      <LicenseOCRDisplay
        fields={ocrFields}
        editingKey={editingKey}
        onStartEdit={setEditingKey}
        onChange={setField}
        onStopEdit={() => setEditingKey(null)}
      />

      {(nameMismatch || expired || expiringSoon || locationMismatch) && (
        <div className="flex flex-col gap-1.5">
          {nameMismatch && (
            <p role="alert" className="flex items-start gap-1.5 rounded-md bg-error/10 px-2.5 py-1.5 text-xs font-medium text-error">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              The license&apos;s business name (&ldquo;{fields.businessName}&rdquo;) doesn&apos;t match the name you entered (&ldquo;{enteredBusinessName}&rdquo;).
            </p>
          )}
          {expired && (
            <p role="alert" className="flex items-start gap-1.5 rounded-md bg-error/10 px-2.5 py-1.5 text-xs font-medium text-error">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              This license expired on {fields.expiryDate}. Please upload a current license before registering.
            </p>
          )}
          {!expired && expiringSoon && remainingDays != null && (
            <p role="alert" className="flex items-start gap-1.5 rounded-md bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-600">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              License expires {fields.expiryDate} ({formatMonthsOrDays(remainingDays)}). Please renew before registering.
            </p>
          )}
          {locationMismatch && (
            <p role="alert" className="flex items-start gap-1.5 rounded-md bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-600">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              The license&apos;s issuing authority doesn&apos;t mention {selectedEmirate} — double-check it matches your selected emirate.
            </p>
          )}
        </div>
      )}

      <Label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-foreground">
        <Checkbox checked={confirmed} onCheckedChange={(c) => setConfirmed(c === true)} />
        I confirm this data is correct
      </Label>

      {saved && (
        <p aria-live="polite" className="flex items-center gap-1.5 text-sm text-success">
          <CheckCircle2 className="size-4" />
          Saved.
        </p>
      )}

      <Button
        type="button"
        disabled={!canSave || saving}
        onClick={() => onSave(fields)}
        className="min-h-12 w-full bg-gold text-foreground hover:bg-gold/85 sm:w-auto sm:self-start"
      >
        {saving ? 'Saving...' : 'Save changes'}
      </Button>
    </div>
  );
}
