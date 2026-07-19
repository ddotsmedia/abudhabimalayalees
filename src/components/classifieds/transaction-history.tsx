'use client';

import { Receipt } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

function formatDate(value: Date | string) {
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

const STATUS_STYLES: Record<string, string> = {
  completed: 'text-success',
  disputed: 'text-error',
  cancelled: 'text-text-secondary',
};

function DisputeButton({ transactionId }: { transactionId: string }) {
  const utils = trpc.useUtils();
  const markDisputed = trpc.classifieds.markTransactionDisputed.useMutation({
    onSuccess: () => {
      utils.classifieds.getSellerTransactions.invalidate();
      utils.classifieds.getSellerPerformance.invalidate();
    },
  });

  const onClick = () => {
    if (!confirm('Mark this transaction as disputed? This will affect the seller’s completion rate.')) return;
    const notes = window.prompt('Add a note about the issue (optional):') ?? undefined;
    markDisputed.mutate({ id: transactionId, notes: notes || undefined });
  };

  return (
    <Button type="button" variant="outline" size="sm" onClick={onClick} disabled={markDisputed.isPending}>
      Dispute
    </Button>
  );
}

// Classifieds Phase 9.2 — shown on `/classifieds/seller/[id]` (owner/
// admin viewers only — task 5's privacy rule) and the `/dashboard`
// "My Sales" tab. Omitting `sellerId` defaults the query to the caller's
// own transactions (the dashboard's self-view); the seller page passes
// it explicitly. A FORBIDDEN response (not a participant/admin) renders
// nothing at all rather than an error — the section simply doesn't
// exist for a viewer it isn't meant for.
export function TransactionHistory({ sellerId }: { sellerId?: string }) {
  const { data, isLoading, error } = trpc.classifieds.getSellerTransactions.useQuery({ sellerId });

  if (error) return null;
  if (isLoading) {
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-16 rounded-lg" />
        ))}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-10 text-center">
        <Receipt className="size-8 text-text-secondary" strokeWidth={1.5} />
        <p className="text-sm text-text-secondary">No completed sales yet.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {data.map((t) => (
        <div key={t.id} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">{t.listingTitle}</p>
            <p className="truncate text-xs text-text-secondary">
              Sold to {t.buyerName} · {formatDate(t.completedAt)}
            </p>
            {t.transactionNotes && <p className="mt-1 text-xs text-text-secondary italic">{t.transactionNotes}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className={`text-xs font-medium capitalize ${STATUS_STYLES[t.status] ?? 'text-text-secondary'}`}>{t.status}</span>
            {t.status === 'completed' && <DisputeButton transactionId={t.id} />}
          </div>
        </div>
      ))}
    </div>
  );
}
