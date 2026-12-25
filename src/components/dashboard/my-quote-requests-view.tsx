'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FileText, Scale } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

type QuoteRow = {
  id: string;
  quoteRequestId: string;
  supplierId: string;
  supplierName: string;
  unitPrice: string;
  totalPrice: string;
  validityDays: number;
  paymentTerms: string | null;
  deliveryTimeDays: number | null;
  isAccepted: boolean;
  createdAt: Date | string;
};

type QuoteRequestRow = {
  id: string;
  productId: string;
  productName: string;
  businessId: string;
  businessName: string;
  quantity: number;
  urgency: 'standard' | 'urgent';
  notes: string | null;
  createdAt: Date | string;
  status: 'pending' | 'received' | 'accepted';
  quotes: QuoteRow[];
};

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-muted text-text-secondary',
  received: 'bg-gold/15 text-gold-text',
  accepted: 'bg-success/15 text-success',
};

function money(value: string) {
  return `AED ${Number(value).toLocaleString()}`;
}

// Business Directory Phase 9.2 — a `quote_requests` row always targets
// one product, and `businesses.respondToQuote` always resolves the
// responding supplier to that product's own owning business (see that
// mutation's own header comment) — so a single request can only ever
// carry one supplier's quote. "Compare quotes from multiple suppliers"
// (the brief's own literal task 4 framing) therefore means comparing
// across *different* quote requests a buyer sent for comparable
// products/businesses, not multiple quotes nested inside one request.
// Selection state lives here at the list level, not per-card, so a
// buyer can tick one quote from Request A and another from Request B
// and compare them together.
function QuoteCard({ q, selected, disabled, onToggle }: { q: QuoteRow; selected: boolean; disabled: boolean; onToggle: (checked: boolean) => void }) {
  return (
    <label className="flex items-start gap-2 rounded-lg bg-muted/50 p-2.5 text-sm">
      <Checkbox checked={selected} onCheckedChange={(c) => onToggle(c === true)} disabled={!selected && disabled} className="mt-0.5" />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2">
          <span className="font-medium text-foreground">{q.supplierName}</span>
          {q.isAccepted && <span className="rounded-full bg-success/15 px-2 py-0.5 text-xs text-success">Accepted</span>}
        </span>
        <span className="block text-text-secondary">
          {money(q.unitPrice)}/unit &middot; Total {money(q.totalPrice)}
          {q.deliveryTimeDays != null && <> &middot; {q.deliveryTimeDays}d delivery</>}
        </span>
      </span>
    </label>
  );
}

function QuoteRequestCard({
  request,
  selectedIds,
  onToggleQuote,
}: {
  request: QuoteRequestRow;
  selectedIds: string[];
  onToggleQuote: (id: string, checked: boolean) => void;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link href={`/business-directory/${request.businessId}/products/${request.productId}`} className="font-medium text-foreground hover:underline">
            {request.productName} — {request.businessName}
          </Link>
          <p className="text-sm text-text-secondary">
            Qty {request.quantity.toLocaleString()} &middot; {request.urgency === 'urgent' ? 'Urgent' : 'Standard'}
          </p>
          {request.notes && <p className="mt-1 text-xs text-text-secondary">{request.notes}</p>}
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_COLORS[request.status]}`}>{request.status}</span>
      </div>

      {request.quotes.length > 0 && (
        <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
          {request.quotes.map((q) => (
            <QuoteCard
              key={q.id}
              q={q}
              selected={selectedIds.includes(q.id)}
              disabled={selectedIds.length >= 3}
              onToggle={(checked) => onToggleQuote(q.id, checked)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function CompareDialog({ quoteIds, onClose }: { quoteIds: string[] | null; onClose: () => void }) {
  const utils = trpc.useUtils();

  // `enabled` gates the query on a real dialog being open (`quoteIds`
  // non-null, 2-3 selected) — same "let trpc own loading/error state"
  // approach every other query-backed view in this app uses.
  const { data: rows, isLoading, error } = trpc.quotes.compareQuotes.useQuery(
    { quoteIds: quoteIds ?? [] },
    { enabled: quoteIds !== null && quoteIds.length >= 2 }
  );

  const acceptQuote = trpc.quotes.acceptQuote.useMutation({
    onSuccess: () => {
      utils.quotes.getMyQuoteRequests.invalidate();
      onClose();
    },
  });

  return (
    <Dialog open={quoteIds !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] w-[94vw] max-w-3xl overflow-y-auto rounded-xl bg-card p-6">
        <DialogTitle>Compare Quotes</DialogTitle>

        {isLoading && <Skeleton className="mt-4 h-48 rounded-lg" />}
        {error && <p className="mt-4 text-sm text-error">{error.message}</p>}

        {rows && (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((q) => (
              <div key={q.id} className={`flex flex-col gap-1.5 rounded-lg border p-4 text-sm ${q.isAccepted ? 'border-success bg-success/5' : 'border-border'}`}>
                <p className="font-heading font-semibold text-foreground">{q.supplierName}</p>
                <p className="text-xs text-text-secondary">{q.productName}</p>
                <p className="mt-1 text-lg font-semibold text-gold">{money(q.unitPrice)}/unit</p>
                <p className="text-text-secondary">Total: {money(q.totalPrice)}</p>
                <p className="text-text-secondary">
                  Valid {q.validityDays} day{q.validityDays === 1 ? '' : 's'}
                </p>
                <p className="text-text-secondary">Payment: {q.paymentTerms ?? 'Not specified'}</p>
                <p className="text-text-secondary">
                  Delivery: {q.deliveryTimeDays != null ? `${q.deliveryTimeDays} day${q.deliveryTimeDays === 1 ? '' : 's'}` : 'Not specified'}
                </p>

                {q.isAccepted ? (
                  <span className="mt-2 w-fit rounded-full bg-success/15 px-2.5 py-1 text-xs font-medium text-success">Accepted</span>
                ) : (
                  <Button
                    size="sm"
                    disabled={acceptQuote.isPending}
                    onClick={() => acceptQuote.mutate({ id: q.id })}
                    className="mt-2 bg-gold text-gold-foreground hover:bg-gold/85"
                  >
                    Accept This Quote
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
        {acceptQuote.error && <p className="mt-2 text-sm text-error">{acceptQuote.error.message}</p>}
      </DialogContent>
    </Dialog>
  );
}

// Business Directory Phase 9.2 task 3 — "buyer dashboard shows 'My
// Quote Requests' (pending/received/accepted), click to compare 2-3
// quotes side-by-side." Same route/nav convention as Business Directory
// Phase 2.3's own "/dashboard/my-bookings" (`MyBookingsView`) — a real
// separate `/dashboard/my-quote-requests` route, not another inline
// dashboard tab.
export function MyQuoteRequestsView() {
  const { data: requests, isLoading } = trpc.quotes.getMyQuoteRequests.useQuery();
  const [selected, setSelected] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[] | null>(null);

  const toggleQuote = (id: string, checked: boolean) => {
    setSelected((prev) => {
      if (checked) return prev.length >= 3 ? prev : [...prev, id];
      return prev.filter((x) => x !== id);
    });
  };

  return (
    <div className="mx-auto max-w-2xl px-4 pt-10 pb-28 sm:px-6">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">My Quote Requests</h1>
      <p className="mt-1 text-text-secondary">
        Track requests you&apos;ve sent to suppliers. Tick 2-3 quotes below (from any request) to compare them side-by-side.
      </p>

      <div className="mt-6 flex flex-col gap-3">
        {isLoading ? (
          <Skeleton className="h-24 rounded-lg" />
        ) : !requests || requests.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <FileText className="size-10 text-text-secondary" strokeWidth={1.5} />
            <p className="text-text-secondary">No quote requests yet.</p>
            <Button render={<Link href="/business-directory" />} className="bg-gold text-gold-foreground hover:bg-gold/85">
              Browse suppliers
            </Button>
          </div>
        ) : (
          (requests as QuoteRequestRow[]).map((r) => (
            <QuoteRequestCard key={r.id} request={r} selectedIds={selected} onToggleQuote={toggleQuote} />
          ))
        )}
      </div>

      {selected.length >= 2 && (
        <div className="fixed inset-x-0 bottom-(--bottom-bar) z-40 flex justify-center border-t border-border bg-card p-3 shadow-lg">
          <Button
            onClick={() => setCompareIds(selected)}
            className="bg-gold text-gold-foreground hover:bg-gold/85"
          >
            <Scale className="size-4" />
            Compare Selected ({selected.length})
          </Button>
        </div>
      )}

      <CompareDialog
        quoteIds={compareIds}
        onClose={() => {
          setCompareIds(null);
          setSelected([]);
        }}
      />
    </div>
  );
}
