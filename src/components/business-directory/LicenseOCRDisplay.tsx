'use client';

import type { LucideIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

// Advanced Business Registration Form, round 2 — Step 2's "extracted
// fields as visual cards with per-field confidence." Purely
// presentational (state lives in `ExtractedDataEditor`, which owns the
// click-to-edit interaction this renders) — each card shows a real
// Tesseract confidence tier when the field was OCR-extracted (see
// ocr.ts's own comment on why this is one real overall-document number
// applied per non-null field, not a fabricated per-field score), or
// "Manually entered" once a person has typed/edited it themselves.
export type OcrFieldConfidence = 'high' | 'medium' | 'low' | 'manual';

export type OcrFieldItem = {
  key: string;
  label: string;
  value: string;
  icon: LucideIcon;
  confidence: OcrFieldConfidence | null;
  type?: 'text' | 'date';
};

const CONFIDENCE_STYLES: Record<OcrFieldConfidence, string> = {
  high: 'bg-success/10 text-success',
  medium: 'bg-amber-500/10 text-amber-600',
  low: 'bg-error/10 text-error',
  manual: 'bg-muted text-text-secondary',
};

const CONFIDENCE_LABELS: Record<OcrFieldConfidence, string> = {
  high: 'High confidence',
  medium: 'Medium confidence',
  low: 'Low confidence — please check',
  manual: 'Manually entered',
};

export function LicenseOCRDisplay({
  fields,
  editingKey,
  onStartEdit,
  onChange,
  onStopEdit,
}: {
  fields: OcrFieldItem[];
  editingKey: string | null;
  onStartEdit: (key: string) => void;
  onChange: (key: string, value: string) => void;
  onStopEdit: () => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {fields.map((field) => {
        const Icon = field.icon;
        const isEditing = editingKey === field.key;
        return (
          <div key={field.key} className="flex items-start gap-2 rounded-lg border border-border bg-card p-2.5">
            <Icon className="mt-1.5 size-4 shrink-0 text-text-secondary" strokeWidth={1.75} />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-center justify-between gap-1">
                <Label htmlFor={`ocr-${field.key}`} className="text-xs text-text-secondary">
                  {field.label}
                </Label>
                {field.confidence && (
                  <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${CONFIDENCE_STYLES[field.confidence]}`}>
                    {CONFIDENCE_LABELS[field.confidence]}
                  </span>
                )}
              </div>
              {isEditing ? (
                <Input
                  id={`ocr-${field.key}`}
                  type={field.type ?? 'text'}
                  value={field.value}
                  autoFocus
                  onChange={(e) => onChange(field.key, e.target.value)}
                  onBlur={onStopEdit}
                  className="min-h-11"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => onStartEdit(field.key)}
                  className="min-h-11 rounded-md px-1.5 py-1 text-left text-sm text-foreground transition-colors duration-200 ease-out hover:bg-muted/50"
                >
                  {field.value || <span className="text-text-secondary italic">Tap to enter</span>}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
