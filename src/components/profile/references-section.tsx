'use client';

import { showDate } from '@/lib/show-date';
import { useState } from 'react';
import { Star, Mail, Clock, X, Users } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={`size-4 ${i < Math.round(rating) ? 'fill-gold text-gold' : 'text-border'}`} />
      ))}
    </div>
  );
}

function ExpiresBadge({ days }: { days: number }) {
  const color = days <= 3 ? 'text-error' : days <= 10 ? 'text-blue-600' : 'text-text-secondary';
  return <span className={`text-xs ${color}`}>{days > 0 ? `Expires in ${days} day${days === 1 ? '' : 's'}` : 'Expired'}</span>;
}

// Advanced Security Phase 4, re-prompted — Feature 3.
export function ReferencesSection() {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.members.getMyReferences.useQuery();
  const revoke = trpc.members.revokeReferenceRequest.useMutation({ onSuccess: () => utils.members.getMyReferences.invalidate() });
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-24 rounded-lg" />
      </div>
    );
  }

  const submitted = data?.submitted ?? [];
  const pending = data?.pending ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-xl font-semibold text-foreground sm:text-2xl">Professional References</h1>
          <p className="mt-1 text-sm text-text-secondary">Ask colleagues, managers, or clients to vouch for your work.</p>
        </div>
        <Button className="bg-gold text-gold-foreground hover:bg-gold/85" onClick={() => setModalOpen(true)}>
          Request Reference
        </Button>
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          {modalOpen && (
            <RequestReferenceDialog
              onDone={() => {
                setModalOpen(false);
                utils.members.getMyReferences.invalidate();
              }}
            />
          )}
        </Dialog>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
          Submitted References
          <span className="rounded-full bg-gold/10 px-2 py-0.5 text-xs font-medium text-gold-text">{submitted.length}</span>
        </h2>
        {submitted.length === 0 ? (
          <p className="text-sm text-text-secondary">No references submitted yet.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {submitted.map((ref) => {
              const isExpanded = expandedId === ref.id;
              const text = ref.referenceText ?? '';
              const truncated = text.length > 160 && !isExpanded ? `${text.slice(0, 160)}…` : text;
              return (
                <div key={ref.id} className="rounded-lg border border-border bg-card p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium text-foreground">{ref.refereeName || 'Anonymous'}</p>
                    {ref.rating != null && <StarRating rating={ref.rating} />}
                  </div>
                  <p className="mt-2 text-sm text-text-secondary">
                    {truncated}
                    {text.length > 160 && (
                      <button type="button" onClick={() => setExpandedId(isExpanded ? null : ref.id)} className="ml-1 font-medium text-gold hover:underline">
                        {isExpanded ? 'Show less' : 'Read more'}
                      </button>
                    )}
                  </p>
                  {ref.submittedAt && <p className="mt-2 text-xs text-text-secondary">Submitted {showDate(new Date(ref.submittedAt))}</p>}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="font-heading text-lg font-semibold text-foreground">Pending References</h2>
        {pending.length === 0 ? (
          <p className="text-sm text-text-secondary">No pending requests.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {pending.map((req) => (
              <div key={req.id} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-4 shadow-sm">
                <div className="flex min-w-0 items-center gap-3">
                  <Mail className="size-4 shrink-0 text-text-secondary" />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{req.refereeEmail}</p>
                    <p className="flex items-center gap-1 text-xs text-text-secondary">
                      <Clock className="size-3" /> Requested {showDate(new Date(req.requestedAt))} · <ExpiresBadge days={req.expiresInDays} />
                    </p>
                  </div>
                </div>
                <Button type="button" variant="ghost" size="sm" disabled={revoke.isPending} onClick={() => revoke.mutate({ requestId: req.id })} className="shrink-0 text-text-secondary hover:text-error">
                  <X className="size-4" /> Cancel
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {submitted.length === 0 && pending.length === 0 && (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <Users className="size-8 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No references yet — request one to start building your credibility.</p>
        </div>
      )}
    </div>
  );
}

function RequestReferenceDialog({ onDone }: { onDone: () => void }) {
  const [refereeName, setRefereeName] = useState('');
  const [refereeEmail, setRefereeEmail] = useState('');
  const [sent, setSent] = useState(false);
  const requestReference = trpc.members.requestReference.useMutation({ onSuccess: () => setSent(true) });

  return (
    <DialogContent className="w-[92vw] max-w-md rounded-xl bg-card p-6">
      <DialogTitle>Request a Reference</DialogTitle>
      {sent ? (
        <div className="mt-4 flex flex-col gap-3">
          <p role="status" className="text-sm text-success">
            Request sent to {refereeEmail}.
          </p>
          <Button type="button" onClick={onDone} className="w-fit bg-gold text-gold-foreground hover:bg-gold/85">
            Done
          </Button>
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="referee-name">Referee name (optional)</Label>
            <Input id="referee-name" value={refereeName} onChange={(e) => setRefereeName(e.target.value)} maxLength={255} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="referee-email">Referee email</Label>
            <Input id="referee-email" type="email" value={refereeEmail} onChange={(e) => setRefereeEmail(e.target.value)} required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="referee-message">Message (optional)</Label>
            <Textarea id="referee-message" rows={3} placeholder="Add a personal note (not sent yet — coming soon)" disabled />
          </div>
          {requestReference.error && <p className="text-sm text-error">{requestReference.error.message}</p>}
          <Button
            type="button"
            disabled={requestReference.isPending || !refereeEmail.trim()}
            onClick={() => requestReference.mutate({ refereeEmail: refereeEmail.trim(), refereeName: refereeName.trim() || undefined })}
            className="w-fit bg-gold text-gold-foreground hover:bg-gold/85"
          >
            Send Request
          </Button>
        </div>
      )}
    </DialogContent>
  );
}
