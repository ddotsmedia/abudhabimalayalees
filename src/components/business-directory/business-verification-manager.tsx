'use client';

import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ShieldCheck, Upload } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BUSINESS_DOCUMENT_TYPE_VALUES, BUSINESS_VERIFICATION_LEVEL_VALUES } from '@/server/db/schema/enums';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png'] as const;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_FILES_PER_SUBMIT = 10;

type DocumentType = (typeof BUSINESS_DOCUMENT_TYPE_VALUES)[number];
type VerificationLevel = (typeof BUSINESS_VERIFICATION_LEVEL_VALUES)[number];

// Business Registration Steps 3-4 — 4 new document types were added
// additively to this shared enum (bank_statement/id_copy/insurance/
// other, for the new /business-register document-verification section);
// this pre-existing trust-tier upload form's own `Record` needed to stay
// exhaustive against the wider enum, so the 4 new labels are added here
// too even though this form's own dropdown UI wasn't otherwise touched.
const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  license: 'Trade license',
  vat_certificate: 'VAT certificate',
  certificate: 'Other certificate',
  registration: 'Registration paper',
  bank_statement: 'Bank statement',
  id_copy: 'ID copy',
  insurance: 'Insurance',
  other: 'Other',
};

const TIER_LABELS: Record<VerificationLevel, string> = {
  unverified: 'Unverified',
  basic: 'Basic',
  advanced: 'Advanced',
  premium: 'Premium',
};

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

type MyBusiness = { id: string; name: string };

// Business Directory Phase 8.1 task 4 — "a simple form to upload
// license/VAT-cert/other docs and see current status/tier." Same
// per-business-section shape as BusinessCaseStudiesManager (task 3's
// own owner-facing submission pattern for this app), same fileToBase64
// upload helper.
function BusinessVerificationSection({ business }: { business: MyBusiness }) {
  const utils = trpc.useUtils();
  const { data: status, isLoading } = trpc.businesses.getVerificationStatus.useQuery({ businessId: business.id });
  const [documentType, setDocumentType] = useState<DocumentType>('license');
  const [error, setError] = useState<string | null>(null);
  const filesRef = useRef<HTMLInputElement>(null);

  const requestVerification = trpc.businesses.requestVerification.useMutation({
    onSuccess: () => {
      utils.businesses.getVerificationStatus.invalidate({ businessId: business.id });
      if (filesRef.current) filesRef.current.value = '';
    },
  });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const files = Array.from(filesRef.current?.files ?? []).slice(0, MAX_FILES_PER_SUBMIT);
    if (files.length === 0) {
      setError('Choose at least one file to upload.');
      return;
    }
    for (const f of files) {
      if (!(ACCEPTED_TYPES as readonly string[]).includes(f.type)) {
        setError('Only JPEG or PNG images are supported.');
        return;
      }
      if (f.size > MAX_UPLOAD_BYTES) {
        setError('Each file must be 10MB or smaller.');
        return;
      }
    }

    try {
      const documents = await Promise.all(
        files.map(async (f) => ({
          documentType,
          file: { filename: f.name, contentType: f.type as (typeof ACCEPTED_TYPES)[number], dataBase64: await fileToBase64(f) },
        }))
      );
      await requestVerification.mutateAsync({ businessId: business.id, documents });
    } catch {
      // trpc's own error surfaces via requestVerification.error below.
    }
  };

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <h2 className="font-heading text-lg font-semibold text-foreground">{business.name}</h2>

      {isLoading ? (
        <Skeleton className="h-10 rounded-lg" />
      ) : (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="flex items-center gap-1.5 rounded-full bg-gold/10 px-2.5 py-1 font-medium text-foreground/90">
            <ShieldCheck className="size-3.5 text-gold" />
            {TIER_LABELS[status?.level ?? 'unverified']} tier
          </span>
          <span className="text-text-secondary">
            Request status: {status?.status ?? 'unverified'}
            {status?.checkedAt ? ` · last checked ${new Date(status.checkedAt).toLocaleDateString('en-GB')}` : ''}
          </span>
        </div>
      )}

      {status?.notes && (
        <p className="rounded-lg border border-border bg-background p-3 text-sm text-text-secondary">
          Admin notes: {status.notes}
        </p>
      )}

      {status && status.documents.length > 0 && (
        <div>
          <p className="text-sm font-medium text-foreground">Submitted documents</p>
          <ul className="mt-1 flex flex-col gap-1 text-sm text-text-secondary">
            {status.documents.map((doc) => (
              <li key={doc.id}>
                {DOCUMENT_TYPE_LABELS[doc.documentType]} — {new Date(doc.uploadDate).toLocaleDateString('en-GB')}
              </li>
            ))}
          </ul>
        </div>
      )}

      <form onSubmit={onSubmit} className="flex flex-col gap-3 border-t border-border pt-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`doc-type-${business.id}`}>Document type</Label>
          <Select value={documentType} onValueChange={(v) => setDocumentType(v as DocumentType)}>
            <SelectTrigger id={`doc-type-${business.id}`} className="h-10 rounded-lg bg-background">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {BUSINESS_DOCUMENT_TYPE_VALUES.map((t) => (
                <SelectItem key={t} value={t}>
                  {DOCUMENT_TYPE_LABELS[t]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`doc-files-${business.id}`}>File(s) — JPEG or PNG, up to 10MB each</Label>
          <input
            ref={filesRef}
            id={`doc-files-${business.id}`}
            type="file"
            accept="image/jpeg,image/png"
            multiple
            className="text-sm text-text-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-gold/15 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-gold-text"
          />
        </div>
        {error && <p className="text-sm text-error">{error}</p>}
        {requestVerification.error && <p className="text-sm text-error">{requestVerification.error.message}</p>}
        <Button type="submit" disabled={requestVerification.isPending} className="self-start bg-gold text-gold-foreground hover:bg-gold/85">
          <Upload className="size-4" />
          {requestVerification.isPending ? 'Submitting...' : 'Submit for verification'}
        </Button>
      </form>
    </div>
  );
}

export function BusinessVerificationManager() {
  const { data: myBusinesses, isLoading } = trpc.businesses.getMyBusinesses.useQuery();

  if (isLoading) return <Skeleton className="h-32 rounded-lg" />;

  const businesses = (myBusinesses as MyBusiness[] | undefined) ?? [];

  if (businesses.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-8 text-center shadow-sm">
        <ShieldCheck className="size-8 text-text-secondary" strokeWidth={1.5} />
        <p className="text-text-secondary">You don&apos;t have any registered businesses yet.</p>
        <Button render={<Link href="/business-register" />} className="bg-gold text-gold-foreground hover:bg-gold/85">
          Register a business
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {businesses.map((business) => (
        <BusinessVerificationSection key={business.id} business={business} />
      ))}
    </div>
  );
}
