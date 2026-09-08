'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Circle, Clock, FileText, Loader2, ShieldAlert, ShieldCheck, UploadCloud, XCircle } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] as const;
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

const LEVEL_LABELS = ['Unverified', 'Email Verified', 'Phone Verified', 'Document Verified', 'Professional Verified'] as const;

const TYPE_LABELS: Record<string, string> = {
  email: 'Email',
  phone: 'Phone',
  document: 'Document (Emirates ID/Passport)',
  professional: 'Professional (Employment)',
};

const STATUS_STYLE: Record<string, { icon: typeof Clock; className: string }> = {
  pending: { icon: Clock, className: 'text-text-secondary' },
  approved: { icon: CheckCircle2, className: 'text-success' },
  rejected: { icon: XCircle, className: 'text-error' },
  expired: { icon: ShieldAlert, className: 'text-text-secondary' },
};

function daysUntil(date: string | Date): number {
  return Math.ceil((new Date(date).getTime() - Date.now()) / 86_400_000);
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

// Advanced Security Phase 4.1 — the four-step verification ladder. Steps
// 1-2 (email/phone) are handled entirely by the pre-existing /verify-email
// and /verify-phone flows (Registration Phase 1.2/1.3) — this section just
// links out to them rather than duplicating that UI. Steps 3-4 are this
// phase's own new upload-and-await-admin-review flow.
export function VerifySection() {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.verification.getMyRequests.useQuery();
  const submitRequest = trpc.verification.submitRequest.useMutation({
    onSuccess: () => utils.verification.getMyRequests.invalidate(),
  });
  const cancelRequest = trpc.verification.cancelRequest.useMutation({
    onSuccess: () => utils.verification.getMyRequests.invalidate(),
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [pendingType, setPendingType] = useState<'document' | 'professional' | null>(null);

  const level = data?.verificationLevel ?? 0;
  const requests = data?.requests ?? [];
  const hasPending = (type: 'document' | 'professional') => requests.some((r) => r.verificationType === type && r.status === 'pending');

  const handleFile = async (type: 'document' | 'professional', file: File | null) => {
    setUploadError(null);
    if (!file) return;
    if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
      setUploadError('Accepted types: JPEG, PNG, WebP, PDF.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError('File must be 15MB or smaller.');
      return;
    }
    setPendingType(type);
    try {
      const dataBase64 = await fileToBase64(file);
      await submitRequest.mutateAsync({
        verificationType: type,
        file: { filename: file.name, contentType: file.type as (typeof ACCEPTED_TYPES)[number], dataBase64 },
      });
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not submit that document.');
    } finally {
      setPendingType(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-24 rounded-lg" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div>
        <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
          <ShieldCheck className="size-5 text-gold" /> Identity Verification
        </h2>
        <p className="text-sm text-text-secondary">
          Current level: <span className="font-medium text-foreground">{level} · {LEVEL_LABELS[level]}</span>
        </p>
      </div>

      <ol className="flex flex-col gap-3">
        {LEVEL_LABELS.map((label, i) => {
          const step = i as 0 | 1 | 2 | 3 | 4;
          if (step === 0) return null;
          const achieved = level >= step;
          return (
            <li key={step} className="flex items-start gap-3">
              {achieved ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" /> : <Circle className="mt-0.5 size-5 shrink-0 text-text-secondary" />}
              <div className="flex-1">
                <p className={achieved ? 'font-medium text-foreground' : 'text-text-secondary'}>
                  Level {step} — {label}
                </p>
                {!achieved && level === step - 1 && (
                  <div className="mt-1">
                    {step === 1 && (
                      <Link href="/verify-email" className="text-sm text-gold underline underline-offset-2 hover:text-gold/80">
                        Verify your email
                      </Link>
                    )}
                    {step === 2 && (
                      <Link href="/verify-phone" className="text-sm text-gold underline underline-offset-2 hover:text-gold/80">
                        Verify your phone
                      </Link>
                    )}
                    {(step === 3 || step === 4) && (
                      <UploadStep
                        type={step === 3 ? 'document' : 'professional'}
                        disabled={hasPending(step === 3 ? 'document' : 'professional')}
                        isSubmitting={pendingType === (step === 3 ? 'document' : 'professional')}
                        fileInputRef={fileInputRef}
                        onSelect={(file) => handleFile(step === 3 ? 'document' : 'professional', file)}
                      />
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {uploadError && (
        <p role="alert" className="text-sm text-error">
          {uploadError}
        </p>
      )}

      {requests.length > 0 && (
        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <h3 className="text-sm font-medium text-foreground">Your requests</h3>
          {requests.map((req) => {
            const style = STATUS_STYLE[req.status] ?? STATUS_STYLE.pending;
            const StatusIcon = style.icon;
            return (
              <div key={req.id} className="flex items-start gap-3 rounded-lg border border-border p-3">
                <FileText className="mt-0.5 size-4 shrink-0 text-text-secondary" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground">{TYPE_LABELS[req.verificationType] ?? req.verificationType}</p>
                  <p className={`flex items-center gap-1 text-xs ${style.className}`}>
                    <StatusIcon className="size-3.5" />
                    {req.status[0].toUpperCase() + req.status.slice(1)} · Submitted {new Date(req.createdAt).toLocaleDateString()}
                  </p>
                  {req.status === 'rejected' && req.adminNotes && (
                    <p className="mt-1 flex items-start gap-1 text-xs text-error">
                      <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
                      {req.adminNotes}
                    </p>
                  )}
                  {req.status === 'approved' && req.expiresAt && (
                    <p className="mt-1 text-xs text-text-secondary">
                      {daysUntil(req.expiresAt) > 0 ? `Expires in ${daysUntil(req.expiresAt)} day${daysUntil(req.expiresAt) === 1 ? '' : 's'}` : 'Expired — resubmit to renew'}
                    </p>
                  )}
                </div>
                {req.status === 'pending' && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={cancelRequest.isPending}
                    onClick={() => cancelRequest.mutate({ requestId: req.id })}
                    className="shrink-0 text-text-secondary hover:text-error"
                  >
                    Cancel
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function UploadStep({
  type,
  disabled,
  isSubmitting,
  fileInputRef,
  onSelect,
}: {
  type: 'document' | 'professional';
  disabled: boolean;
  isSubmitting: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onSelect: (file: File | null) => void;
}) {
  if (disabled) {
    return <p className="text-sm text-text-secondary">Awaiting admin review…</p>;
  }
  return (
    <div>
      <Button type="button" variant="outline" size="sm" disabled={isSubmitting} onClick={() => fileInputRef.current?.click()}>
        {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <UploadCloud className="size-4" />}
        Upload {type === 'document' ? 'Emirates ID/passport' : 'employment letter'}
      </Button>
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_TYPES.join(',')}
        className="hidden"
        disabled={isSubmitting}
        onChange={(e) => onSelect(e.target.files?.[0] ?? null)}
      />
    </div>
  );
}
