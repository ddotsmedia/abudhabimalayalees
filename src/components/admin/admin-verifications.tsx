'use client';

import { useState } from 'react';
import { BadgeCheck, FileText } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const TYPE_LABELS: Record<string, string> = {
  email: 'Email',
  phone: 'Phone',
  document: 'Document (Emirates ID/Passport)',
  professional: 'Professional (Employment)',
};

const TABS = [
  { key: 'pending' as const, label: 'Verification Queue' },
  { key: 'archive' as const, label: 'Archive' },
  { key: 'documents' as const, label: 'Business Documents' },
];

type PendingItem = {
  id: string;
  memberId: string;
  memberName: string;
  memberPhoto: string | null;
  verificationType: string;
  status: string;
  documentUrl: string | null;
  adminNotes: string | null;
  createdAt: Date | string;
  reviewedAt: Date | string | null;
  expiresAt: Date | string | null;
};

function isImageUrl(url: string): boolean {
  return /\.(jpe?g|png|webp)(\?.*)?$/i.test(url);
}

// Advanced Security Phase 4.1 task 5 — the admin queue for member
// identity verification, same list-page + review-dialog shape as
// AdminVaultAudit (Registration Phase 4.4) and VerificationReviewPanel
// (Registration Phase 4.2), but for this phase's own `verification_requests`
// rather than either of those.
//
// Re-prompted extension: a "Verification Queue"/"Archive" tab (task's
// own "Approved requests move to archive tab"), a type filter, a sort
// toggle (default oldest-first, matching the task's own "sort by oldest
// first"), and an inline image/PDF preview in the review dialog instead
// of a plain external link.
export function AdminVerifications() {
  const utils = trpc.useUtils();
  const [tab, setTab] = useState<'pending' | 'archive' | 'documents'>('pending');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [sort, setSort] = useState<'oldest' | 'newest'>('oldest');
  const [page, setPage] = useState(1);
  const [reviewing, setReviewing] = useState<PendingItem | null>(null);

  // Archive has no single "status" value — 'approved' is the archive's
  // own default view; a member can still switch type without leaving
  // the tab. Rejected/expired requests are reachable by combining the
  // type filter with a status the query itself defaults to per-tab.
  const status = tab === 'archive' ? 'approved' : 'pending';
  const { data, isLoading } = trpc.admin.getPendingVerifications.useQuery(
    {
      page,
      status,
      type: typeFilter === 'all' ? undefined : (typeFilter as 'email' | 'phone' | 'document' | 'professional'),
      sort,
    },
    { enabled: tab !== 'documents' }
  );

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Identity Verifications</h1>
      <p className="mt-1 text-sm text-text-secondary">
        {tab === 'documents' ? 'Business Registration Steps 3-4 document queue' : data ? `${data.total} ${tab === 'pending' ? 'pending' : 'archived'} request(s)` : 'Loading...'}
      </p>

      <div className="mt-4 flex gap-1 border-b border-border">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => {
              setTab(key);
              setPage(1);
            }}
            className={`border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
              tab === key ? 'border-gold text-foreground' : 'border-transparent text-text-secondary hover:text-foreground'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'documents' && <BusinessDocumentsQueue />}

      {tab !== 'documents' && (
      <>
      <div className="mt-4 flex flex-wrap gap-3">
        <Select
          value={typeFilter}
          onValueChange={(v) => {
            if (!v) return;
            setTypeFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {Object.entries(TYPE_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={sort} onValueChange={(v) => setSort(v as 'oldest' | 'newest')}>
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="oldest">Oldest first</SelectItem>
            <SelectItem value="newest">Newest first</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="mt-6 flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-3 text-center">
          <BadgeCheck className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No {tab === 'pending' ? 'pending' : 'archived'} verification requests.</p>
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-2">
          {data.items.map((item) => (
            <div key={item.id} className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <FileText className="size-5 shrink-0 text-text-secondary" />
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{item.memberName}</p>
                  <p className="truncate text-sm text-text-secondary">
                    {TYPE_LABELS[item.verificationType] ?? item.verificationType} · Submitted {new Date(item.createdAt).toLocaleDateString()}
                    {tab === 'archive' && ` · ${item.status[0].toUpperCase() + item.status.slice(1)}`}
                  </p>
                </div>
              </div>
              {tab === 'pending' && (
                <Button variant="outline" size="sm" onClick={() => setReviewing(item)} className="shrink-0">
                  Review
                </Button>
              )}
            </div>
          ))}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            Previous
          </Button>
          <span className="text-sm text-text-secondary">
            Page {data.page} of {data.totalPages}
          </span>
          <Button variant="outline" disabled={page >= data.totalPages} onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}>
            Next
          </Button>
        </div>
      )}
      </>
      )}

      <Dialog open={!!reviewing} onOpenChange={(open) => !open && setReviewing(null)}>
        {reviewing && (
          <ReviewDialogContent
            item={reviewing}
            onDone={() => {
              setReviewing(null);
              utils.admin.getPendingVerifications.invalidate();
            }}
          />
        )}
      </Dialog>
    </div>
  );
}

function ReviewDialogContent({ item, onDone }: { item: PendingItem; onDone: () => void }) {
  const [notes, setNotes] = useState('');
  const reviewVerification = trpc.admin.reviewVerification.useMutation({ onSuccess: onDone });

  return (
    <DialogContent className="max-h-[85vh] w-[92vw] max-w-lg overflow-y-auto rounded-xl bg-card p-6">
      <DialogTitle>Review — {item.memberName}</DialogTitle>
      <div className="mt-4 flex flex-col gap-4">
        <p className="text-sm text-text-secondary">{TYPE_LABELS[item.verificationType] ?? item.verificationType}</p>
        {item.documentUrl && (
          <div className="flex flex-col gap-2">
            {isImageUrl(item.documentUrl) ? (
              // An admin-only review lightbox for an arbitrary uploaded
              // file path; next/image's own domain allowlist doesn't fit
              // a user-uploaded, storage-adapter-relative URL here.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.documentUrl} alt="Submitted document" className="max-h-96 w-full rounded-lg border border-border object-contain" />
            ) : (
              <iframe src={item.documentUrl} title="Submitted document" className="h-96 w-full rounded-lg border border-border" />
            )}
            <a href={item.documentUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-gold underline underline-offset-2 hover:text-gold/80">
              <FileText className="size-4" />
              Open in a new tab
            </a>
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="review-notes">Notes (shown to the member)</Label>
          <Textarea id="review-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} maxLength={2000} />
        </div>
        {reviewVerification.error && <p className="text-sm text-error">{reviewVerification.error.message}</p>}
        <div className="flex gap-2">
          <Button
            variant="destructive"
            disabled={reviewVerification.isPending}
            onClick={() => reviewVerification.mutate({ requestId: item.id, approved: false, notes: notes.trim() || undefined })}
          >
            Reject
          </Button>
          <Button
            disabled={reviewVerification.isPending}
            className="bg-gold text-foreground hover:bg-gold/85"
            onClick={() => reviewVerification.mutate({ requestId: item.id, approved: true, notes: notes.trim() || undefined })}
          >
            Approve
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  license: 'Trade License',
  certificate: 'Certificate',
  registration: 'Commercial Registration (CR)',
  vat_certificate: 'VAT Certificate',
  bank_statement: 'Bank Statement',
  id_copy: 'ID Copy',
  insurance: 'Insurance',
  other: 'Other',
};

type PendingDocument = {
  id: string;
  businessId: string;
  businessName: string;
  documentType: string;
  aiDetectedType: string | null;
  aiConfidence: number | null;
  fileUrl: string;
  ocrExtractedData: { businessName: string | null; licenseNumber: string | null; issuer: string | null; expiryDate: string | null; confidence: number | null } | null;
  verificationId: string | null;
  ownerConfirmed: boolean;
  uploadDate: Date | string;
};

// Business Registration Steps 3-4 — Step 4's "Documents queued for admin
// review" queue, sibling to the existing member-identity queue above
// rather than unified with it — the two have genuinely different shapes
// (per-document business review vs. per-request member review, see
// admin.ts's own comment on `getPendingBusinessDocuments`).
function BusinessDocumentsQueue() {
  const utils = trpc.useUtils();
  const [page, setPage] = useState(1);
  const [reviewing, setReviewing] = useState<PendingDocument | null>(null);
  const { data, isLoading } = trpc.admin.getPendingBusinessDocuments.useQuery({ page });

  return (
    <div className="mt-4">
      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="mt-12 flex flex-col items-center gap-3 text-center">
          <BadgeCheck className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No documents queued for review.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {data.items.map((item) => (
            <div key={item.id} className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <FileText className="size-5 shrink-0 text-text-secondary" />
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{item.businessName}</p>
                  <p className="truncate text-sm text-text-secondary">
                    {DOCUMENT_TYPE_LABELS[item.documentType] ?? item.documentType} · {item.verificationId ?? 'No ID'} · Submitted {new Date(item.uploadDate).toLocaleDateString()}
                    {item.aiDetectedType && item.aiDetectedType !== item.documentType && ' · Type mismatch flagged'}
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => setReviewing(item as PendingDocument)} className="shrink-0">
                Review
              </Button>
            </div>
          ))}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            Previous
          </Button>
          <span className="text-sm text-text-secondary">
            Page {data.page} of {data.totalPages}
          </span>
          <Button variant="outline" disabled={page >= data.totalPages} onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}>
            Next
          </Button>
        </div>
      )}

      <Dialog open={!!reviewing} onOpenChange={(open) => !open && setReviewing(null)}>
        {reviewing && (
          <DocumentReviewDialogContent
            item={reviewing}
            onDone={() => {
              setReviewing(null);
              utils.admin.getPendingBusinessDocuments.invalidate();
            }}
          />
        )}
      </Dialog>
    </div>
  );
}

function DocumentReviewDialogContent({ item, onDone }: { item: PendingDocument; onDone: () => void }) {
  const [notes, setNotes] = useState('');
  const reviewDocument = trpc.admin.reviewBusinessDocument.useMutation({ onSuccess: onDone });

  return (
    <DialogContent className="max-h-[85vh] w-[92vw] max-w-lg overflow-y-auto rounded-xl bg-card p-6">
      <DialogTitle>
        Review — {item.businessName} ({DOCUMENT_TYPE_LABELS[item.documentType] ?? item.documentType})
      </DialogTitle>
      <div className="mt-4 flex flex-col gap-4">
        {item.verificationId && <p className="text-xs text-text-secondary">Verification ID: {item.verificationId}</p>}
        {isImageUrl(item.fileUrl) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.fileUrl} alt="Submitted document" className="max-h-96 w-full rounded-lg border border-border object-contain" />
        ) : (
          <iframe src={item.fileUrl} title="Submitted document" className="h-96 w-full rounded-lg border border-border" />
        )}

        {item.ocrExtractedData && (
          <div className="grid gap-1 rounded-lg bg-muted/30 p-3 text-xs">
            {item.ocrExtractedData.businessName && <p>Business name: {item.ocrExtractedData.businessName}</p>}
            {item.ocrExtractedData.licenseNumber && <p>Reference #: {item.ocrExtractedData.licenseNumber}</p>}
            {item.ocrExtractedData.issuer && <p>Issuer: {item.ocrExtractedData.issuer}</p>}
            {item.ocrExtractedData.expiryDate && <p>Expiry: {item.ocrExtractedData.expiryDate}</p>}
            {item.aiDetectedType && <p>AI-detected type: {DOCUMENT_TYPE_LABELS[item.aiDetectedType] ?? item.aiDetectedType}</p>}
            {item.aiConfidence != null && <p>Confidence: {Math.round(item.aiConfidence)}%</p>}
          </div>
        )}
        <p className="text-xs text-text-secondary">Owner confirmed data is correct: {item.ownerConfirmed ? 'Yes' : 'Not yet'}</p>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="doc-review-notes">Notes</Label>
          <Textarea id="doc-review-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} maxLength={2000} />
        </div>
        {reviewDocument.error && <p className="text-sm text-error">{reviewDocument.error.message}</p>}
        <div className="flex gap-2">
          <Button
            variant="destructive"
            disabled={reviewDocument.isPending}
            onClick={() => reviewDocument.mutate({ documentId: item.id, approved: false, notes: notes.trim() || undefined })}
          >
            Reject
          </Button>
          <Button
            disabled={reviewDocument.isPending}
            className="bg-gold text-foreground hover:bg-gold/85"
            onClick={() => reviewDocument.mutate({ documentId: item.id, approved: true, notes: notes.trim() || undefined })}
          >
            Approve
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}
