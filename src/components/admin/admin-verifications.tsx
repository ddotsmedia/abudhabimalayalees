'use client';

import { useState } from 'react';
import { BadgeCheck, FileText } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

const TYPE_LABELS: Record<string, string> = {
  email: 'Email',
  phone: 'Phone',
  document: 'Document (Emirates ID/Passport)',
  professional: 'Professional (Employment)',
};

type PendingItem = {
  id: string;
  memberId: string;
  memberName: string;
  memberPhoto: string | null;
  verificationType: string;
  documentUrl: string | null;
  createdAt: Date | string;
};

// Advanced Security Phase 4.1 task 5 — the admin queue for member
// identity verification, same list-page + review-dialog shape as
// AdminVaultAudit (Registration Phase 4.4) and VerificationReviewPanel
// (Registration Phase 4.2), but for this phase's own `verification_requests`
// rather than either of those.
export function AdminVerifications() {
  const utils = trpc.useUtils();
  const [page, setPage] = useState(1);
  const [reviewing, setReviewing] = useState<PendingItem | null>(null);
  const { data, isLoading } = trpc.admin.getPendingVerifications.useQuery({ page });

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Identity Verifications</h1>
      <p className="mt-1 text-sm text-text-secondary">{data ? `${data.total} pending request(s)` : 'Loading...'}</p>

      {isLoading ? (
        <div className="mt-6 flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-3 text-center">
          <BadgeCheck className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No pending verification requests.</p>
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-2">
          {data.items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3">
                <FileText className="size-5 shrink-0 text-text-secondary" />
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{item.memberName}</p>
                  <p className="truncate text-sm text-text-secondary">
                    {TYPE_LABELS[item.verificationType] ?? item.verificationType} · Submitted {new Date(item.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => setReviewing(item)} className="shrink-0">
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
          <a
            href={item.documentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-lg border border-border p-3 text-sm text-gold underline underline-offset-2 hover:text-gold/80"
          >
            <FileText className="size-4" />
            View submitted document
          </a>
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
