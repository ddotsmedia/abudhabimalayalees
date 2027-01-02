'use client';

import { useState } from 'react';
import { Pager } from '@/components/ui/pager';
import { MessageSquareWarning, ShieldAlert, Sparkles } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import { StarRow } from '@/components/classifieds/classified-rating';

// Mirrors src/lib/review-spam-detection.ts's LOW_RISK_THRESHOLD/
// HIGH_RISK_THRESHOLD — duplicated as plain numbers rather than
// importing that module here, since it pulls in `@/server/db` (a real
// Postgres connection at module load) which must never reach a client
// bundle.
const LOW_RISK_THRESHOLD = 30;
const HIGH_RISK_THRESHOLD = 60;

function riskColor(score: number) {
  if (score > HIGH_RISK_THRESHOLD) return 'bg-error/15 text-error';
  if (score >= LOW_RISK_THRESHOLD) return 'bg-gold/20 text-gold-text';
  return 'bg-success/15 text-success';
}

type Show = 'waiting' | 'approved' | 'rejected';
const TABS: [Show, string][] = [['waiting', 'Waiting'], ['approved', 'On website'], ['rejected', 'Rejected']];

export function AdminReviewsManager() {
  const utils = trpc.useUtils();
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const [show, setShow] = useState<Show>('waiting');
  const [sure, setSure] = useState<string | null>(null);

  const { data, isLoading } = trpc.admin.getModeratedReviews.useQuery({ page, show });

  const invalidate = () => {
    utils.admin.getModeratedReviews.invalidate();
    setSelected(new Set());
  };
  const approve = trpc.admin.approveReview.useMutation({ onSuccess: invalidate });
  const reject = trpc.admin.rejectReview.useMutation({ onSuccess: invalidate });
  const remove = trpc.admin.deleteReview.useMutation({ onSuccess: invalidate });

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (!data) return;
    setSelected((prev) => (prev.size === data.items.length ? new Set() : new Set(data.items.map((r) => r.id))));
  };

  // Task 4's "batch actions" — parallel calls to the same single-review
  // mutations rather than a dedicated bulk procedure; this queue is a
  // few dozen rows at a time (ADMIN_PAGE_SIZE), not a scale that needs
  // its own batched SQL statement.
  const batchApprove = async () => {
    await Promise.all(Array.from(selected).map((id) => approve.mutateAsync({ id })));
  };
  const batchReject = async () => {
    await Promise.all(Array.from(selected).map((id) => reject.mutateAsync({ id })));
  };

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Review Moderation</h1>
      <p className="mt-1 text-sm text-text-secondary">
        {data ? `${data.total} ${show === 'waiting' ? 'waiting for you' : show === 'approved' ? 'on the website' : 'rejected'}` : 'Loading...'}. A review is public only after you approve it.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {TABS.map(([key, label]) => (
          <Button key={key} variant={show === key ? 'default' : 'outline'} aria-pressed={show === key} onClick={() => { setShow(key); setPage(1); setSelected(new Set()); setSure(null); }}>
            {label}
          </Button>
        ))}
      </div>

      {selected.size > 0 && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-gold/40 bg-gold/10 p-3">
          <span className="text-sm font-medium text-foreground">{selected.size} selected</span>
          <Button size="sm" disabled={approve.isPending} onClick={batchApprove} className="bg-gold text-gold-foreground hover:bg-gold/85">
            Approve selected
          </Button>
          <Button size="sm" variant="destructive" disabled={reject.isPending} onClick={batchReject}>
            Reject selected
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="mt-6 flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-3 text-center">
          <MessageSquareWarning className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">{show === 'waiting' ? 'Nothing is waiting for you.' : 'No reviews here.'}</p>
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-text-secondary">
            <Checkbox checked={selected.size === data.items.length} onCheckedChange={toggleAll} />
            Select all on this page
          </label>

          {data.items.map((r) => (
            <div key={r.id} data-testid="review-card" className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4">
              <div className="flex items-start gap-3">
                <Checkbox checked={selected.has(r.id)} onCheckedChange={() => toggle(r.id)} className="mt-1" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-foreground">{r.businessName}</span>
                    <span className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${riskColor(r.riskScore)}`}>
                      <ShieldAlert className="size-3" />
                      Risk {r.riskScore}
                    </span>
                    {r.moderationStatus === 'flagged' && (
                      <span className="rounded-full bg-error/15 px-2.5 py-1 text-xs font-medium text-error">Flagged</span>
                    )}
                    {/* FEATURE: Enhanced Review System — real signal, computed
                        at submission from a completed service booking. */}
                    {r.isVerifiedBooking && (
                      <span className="rounded-full bg-gold/15 px-2.5 py-1 text-xs font-medium text-gold-text">Verified booking</span>
                    )}
                    <StarRow value={r.rating} size="size-3.5" />
                  </div>
                  <p className="mt-1 text-xs text-text-secondary">
                    By {r.reviewerName} · {new Date(r.createdAt).toLocaleString('en-GB')}
                  </p>
                  {r.reviewText && <p className="mt-1.5 text-sm text-foreground/90">{r.reviewText}</p>}
                  {r.moderationNotes && <p className="mt-1.5 text-xs text-text-secondary italic">{r.moderationNotes}</p>}
                  {/* FEATURE: Enhanced Review System — the optional AI second
                      opinion for borderline-risk reviews only; null (nothing
                      rendered) whenever ANTHROPIC_API_KEY is unset, same as
                      this app's other AI features. */}
                  {r.aiAdvisoryNote && (
                    <p className="mt-1.5 flex items-start gap-1 text-xs text-text-secondary italic">
                      <Sparkles className="mt-0.5 size-3 shrink-0 text-gold" strokeWidth={1.75} />
                      AI note: {r.aiAdvisoryNote}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                {sure === r.id ? (
                  <>
                    <span className="self-center text-sm">Delete for good? This cannot be undone.</span>
                    <Button size="sm" variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate({ id: r.id })}>Yes, delete</Button>
                    <Button size="sm" variant="ghost" onClick={() => setSure(null)}>Cancel</Button>
                  </>
                ) : (
                  <Button size="sm" variant="ghost" className="text-error" onClick={() => setSure(r.id)}>Delete</Button>
                )}
                {r.moderationStatus !== 'approved' && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={approve.isPending}
                  onClick={() => approve.mutate({ id: r.id })}
                  className="border-success text-success hover:bg-success/10"
                >
                  Approve
                </Button>
                )}
                {r.moderationStatus !== 'rejected' && (
                <Button
                  size="sm"
                  variant="destructive"
                  disabled={reject.isPending}
                  onClick={() => {
                    const notes = window.prompt('Rejection notes (optional):') ?? undefined;
                    reject.mutate({ id: r.id, notes: notes || undefined });
                  }}
                >
                  {r.moderationStatus === 'approved' ? 'Take off website' : 'Reject'}
                </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {data && <Pager page={page} totalPages={data.totalPages} onPage={setPage} />}
    </div>
  );
}
