'use client';

import { showDate } from '@/lib/show-date';
import { useRef, useState } from 'react';
import { Download, FileText, Loader2, ShieldCheck, UploadCloud } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DOCUMENT_VAULT_TYPE_VALUES } from '@/server/db/schema/enums';

const ACCEPTED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
] as const;
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

const DOCUMENT_TYPE_LABELS: Record<(typeof DOCUMENT_VAULT_TYPE_VALUES)[number], string> = {
  license: 'License',
  certificate: 'Certificate',
  registration: 'Registration',
  other: 'Other',
};

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function isExpiringSoon(expiresAt: Date | string | null): boolean {
  if (!expiresAt) return false;
  const days = (new Date(expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
  return days < 30;
}

// Registration Phase 4.4 — shared by /profile/vault. Upload target
// (own profile vs. a business the caller owns) mirrors the router's own
// `target` union input; only shown as a selector when the caller actually
// owns at least one business, since most members will only ever have the
// one (member) target.
export function VaultSection() {
  const utils = trpc.useUtils();
  const { data: myBusinesses } = trpc.businesses.getMyBusinesses.useQuery();
  const { data: documents, isLoading } = trpc.vault.getDocuments.useQuery();
  const uploadDocument = trpc.vault.uploadDocument.useMutation({
    onSuccess: () => utils.vault.getDocuments.invalidate(),
  });
  const downloadDocument = trpc.vault.downloadDocument.useMutation();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [targetBusinessId, setTargetBusinessId] = useState<string>('member');
  const [documentType, setDocumentType] = useState<(typeof DOCUMENT_VAULT_TYPE_VALUES)[number]>('other');
  const [expiresAt, setExpiresAt] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const handleFile = async (file: File | null) => {
    setUploadError(null);
    if (!file) return;
    if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
      setUploadError('Accepted types: JPEG, PNG, WebP, PDF, DOC or DOCX.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError('File must be 15MB or smaller.');
      return;
    }
    try {
      const dataBase64 = await fileToBase64(file);
      await uploadDocument.mutateAsync({
        ...(targetBusinessId === 'member' ? { target: 'member' } : { target: 'business', businessId: targetBusinessId }),
        documentType,
        expiresAt: expiresAt.trim() || undefined,
        file: { filename: file.name, contentType: file.type as (typeof ACCEPTED_TYPES)[number], dataBase64 },
      });
      setExpiresAt('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not upload that file.');
    }
  };

  const handleDownload = async (documentId: string) => {
    setDownloadingId(documentId);
    try {
      const { fileUrl } = await downloadDocument.mutateAsync({ documentId });
      window.open(fileUrl, '_blank', 'noopener,noreferrer');
    } catch {
      setUploadError('Could not download that document.');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div>
        <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
          <ShieldCheck className="size-5 text-gold" /> Document Vault
        </h2>
        <p className="text-sm text-text-secondary">Files here are stored encrypted and every download is logged.</p>
      </div>

      <div className="flex flex-col gap-3 rounded-lg bg-muted/40 p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {myBusinesses && myBusinesses.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="vaultTarget">Store under</Label>
              <Select value={targetBusinessId} onValueChange={(v) => setTargetBusinessId(v ?? 'member')}>
                <SelectTrigger id="vaultTarget" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">My profile</SelectItem>
                  {myBusinesses.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="vaultDocumentType">Document type</Label>
            <Select value={documentType} onValueChange={(v) => setDocumentType(v as typeof documentType)}>
              <SelectTrigger id="vaultDocumentType" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DOCUMENT_VAULT_TYPE_VALUES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {DOCUMENT_TYPE_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="vaultExpiresAt">Expiry date (optional)</Label>
          <Input id="vaultExpiresAt" type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className="sm:w-56" />
        </div>

        <div
          role="button"
          tabIndex={0}
          aria-label="Upload a document"
          onClick={() => !uploadDocument.isPending && fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !uploadDocument.isPending) {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed border-border p-6 text-center transition-colors outline-none hover:border-gold/60 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {uploadDocument.isPending ? (
            <Loader2 className="size-8 animate-spin text-text-secondary" />
          ) : (
            <UploadCloud className="size-8 text-text-secondary" strokeWidth={1.5} />
          )}
          <p className="text-sm text-text-secondary">Click to browse (JPEG/PNG/WebP/PDF/DOC/DOCX, up to 15MB)</p>
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_TYPES.join(',')}
            className="hidden"
            disabled={uploadDocument.isPending}
            onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
          />
        </div>
        {uploadError && (
          <p role="alert" className="text-sm text-error">
            {uploadError}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        {isLoading && (
          <>
            <span role="status" className="sr-only">
              Loading your documents…
            </span>
            <Skeleton className="h-14 rounded-lg" />
            <Skeleton className="h-14 rounded-lg" />
          </>
        )}

        {!isLoading && documents?.length === 0 && <p className="text-sm text-text-secondary">No documents uploaded yet.</p>}

        {documents?.map((doc) => (
          <div key={doc.id} className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
            <div className="flex min-w-0 items-center gap-3">
              <FileText className="size-5 shrink-0 text-text-secondary" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{DOCUMENT_TYPE_LABELS[doc.documentType]}</p>
                <p className="text-xs text-text-secondary">
                  Uploaded {showDate(new Date(doc.uploadedAt))}
                  {doc.expiresAt && (
                    <span className={isExpiringSoon(doc.expiresAt) ? 'ml-1 font-medium text-error' : 'ml-1'}>
                      · Expires {showDate(new Date(doc.expiresAt))}
                    </span>
                  )}
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              disabled={downloadingId === doc.id}
              onClick={() => handleDownload(doc.id)}
              aria-label={`Download ${DOCUMENT_TYPE_LABELS[doc.documentType]}`}
              className="shrink-0"
            >
              {downloadingId === doc.id ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
