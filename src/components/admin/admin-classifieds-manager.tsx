'use client';

import { useEffect, useState } from 'react';
import { Search, Pencil, Trash2, Tag, BadgeCheck, ShieldAlert } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CLASSIFIED_CATEGORY_VALUES } from '@/components/classifieds/classified-constants';

const STATUS_VALUES = ['active', 'expired', 'sold'] as const;

type Classified = {
  id: string;
  title: string;
  category: (typeof CLASSIFIED_CATEGORY_VALUES)[number];
  price: number | null;
  description: string;
  uaeArea: string;
  status: (typeof STATUS_VALUES)[number];
  posterMemberId: string | null;
  posterName: string | null;
  posterIsVerified: boolean;
  needsReview: boolean;
  riskScore: number;
  flagCount: number;
};

// Classifieds Phase 9.3 — task 3's own literal thresholds.
function riskColor(score: number) {
  if (score > 60) return 'bg-error/15 text-error';
  if (score >= 40) return 'bg-gold/20 text-gold-text';
  return 'bg-success/15 text-success';
}

const FLAG_TYPE_LABELS: Record<string, string> = {
  new_seller_high_price: 'New seller, high price',
  duplicate_photos: 'Duplicate photos',
  scam_keywords: 'Scam keywords',
  too_many_edits: 'Too many edits',
};

function FraudFlagsDialog({ listing, onClose }: { listing: Classified; onClose: () => void }) {
  const utils = trpc.useUtils();
  const { data: flags, isLoading } = trpc.classifieds.getFraudFlags.useQuery({ listingId: listing.id });
  const reviewFlag = trpc.classifieds.adminReviewFraudFlag.useMutation({
    onSuccess: () => utils.classifieds.getFraudFlags.invalidate({ listingId: listing.id }),
  });
  const approveListing = trpc.classifieds.adminUpdate.useMutation({
    onSuccess: () => {
      utils.classifieds.adminList.invalidate();
      onClose();
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] w-[92vw] max-w-lg overflow-y-auto rounded-xl bg-card p-6">
        <DialogTitle className="truncate">Fraud flags — {listing.title}</DialogTitle>
        <div className="mt-2 flex items-center gap-2">
          <span className={`rounded-full px-2.5 py-1 text-sm font-semibold ${riskColor(listing.riskScore)}`}>Risk {listing.riskScore}/100</span>
          {listing.needsReview && (
            <span className="flex items-center gap-1 text-sm font-medium text-error">
              <ShieldAlert className="size-3.5" />
              Hidden from public search
            </span>
          )}
        </div>

        {isLoading ? (
          <Skeleton className="mt-4 h-24 rounded-lg" />
        ) : !flags || flags.length === 0 ? (
          <p className="mt-4 text-sm text-text-secondary">No fraud flags on this listing.</p>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            {flags.map((f) => (
              <div key={f.id} className="rounded-lg border border-border bg-background p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-gold-foreground">{FLAG_TYPE_LABELS[f.flagType] ?? f.flagType}</span>
                  <span className="text-xs text-text-secondary">+{f.riskScore}</span>
                </div>
                <p className="mt-1 text-xs text-text-secondary">Flagged {new Date(f.flaggedAt).toLocaleString('en-GB')}</p>
                {f.adminNotes && <p className="mt-1 text-xs text-foreground/90 italic">{f.adminNotes}</p>}
                {f.manualReviewNeeded && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    disabled={reviewFlag.isPending}
                    onClick={() => {
                      const notes = window.prompt('Notes on this review (optional):') ?? undefined;
                      reviewFlag.mutate({ id: f.id, adminNotes: notes || undefined });
                    }}
                  >
                    Mark reviewed
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}

        {listing.needsReview && (
          <Button
            type="button"
            className="mt-4 w-full bg-gold text-gold-foreground hover:bg-gold/85"
            disabled={approveListing.isPending}
            onClick={() => approveListing.mutate({ id: listing.id, needsReview: false })}
          >
            Approve — restore to public search
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function AdminClassifiedsManager() {
  const utils = trpc.useUtils();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Classified | null>(null);
  const [viewingFlags, setViewingFlags] = useState<Classified | null>(null);

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  const { data, isLoading } = trpc.classifieds.adminList.useQuery({ page, search: search || undefined });

  const updateClassified = trpc.classifieds.adminUpdate.useMutation({
    onSuccess: () => {
      utils.classifieds.adminList.invalidate();
      setEditing(null);
    },
  });
  const deleteClassified = trpc.classifieds.adminDelete.useMutation({
    onSuccess: () => utils.classifieds.adminList.invalidate(),
  });
  // Verified Seller status lives on `members`, not `classifieds` — this
  // reuses the existing generic members.adminUpdate mutation (already
  // adminProcedure-gated) rather than adding a new route, per the
  // Classifieds Phase 1 brief's "no new API routes" instruction.
  const toggleVerified = trpc.members.adminUpdate.useMutation({
    onSuccess: () => utils.classifieds.adminList.invalidate(),
  });

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Classifieds</h1>
      <p className="mt-1 text-sm text-text-secondary">
        {data ? `${data.total} total` : 'Loading...'} — expired/sold listings aren&apos;t shown on the public board.
      </p>

      <div className="relative mt-6 max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-secondary" />
        <Input
          type="search"
          placeholder="Search title or description..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="h-10 rounded-lg bg-card pl-9 text-sm"
        />
      </div>

      {isLoading ? (
        <div className="mt-6 flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-3 text-center">
          <Tag className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No listings match.</p>
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-2">
          {data.items.map((c) => (
            <div
              key={c.id}
              className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">{c.title}</p>
                <p className="truncate text-sm text-text-secondary">
                  {c.uaeArea} · {c.category} ·{' '}
                  <span className={c.status === 'active' ? 'text-gold' : ''}>{c.status}</span>
                </p>
                <p className="truncate text-xs text-text-secondary">
                  Seller: {c.posterName ?? 'No linked member profile'}
                  {c.posterIsVerified && (
                    <span className="ml-1.5 inline-flex items-center gap-0.5 text-gold">
                      <BadgeCheck className="size-3" />
                      Verified
                    </span>
                  )}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {c.flagCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setViewingFlags(c)}
                    className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${riskColor(c.riskScore)}`}
                  >
                    <ShieldAlert className="size-3" />
                    Risk {c.riskScore}
                  </button>
                )}
                {c.needsReview && (
                  <span className="rounded-full bg-error/15 px-2.5 py-1 text-xs font-medium text-error">Under Review</span>
                )}
                {c.posterMemberId && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={toggleVerified.isPending}
                    onClick={() => toggleVerified.mutate({ id: c.posterMemberId!, isVerified: !c.posterIsVerified })}
                  >
                    <BadgeCheck className="size-3.5" />
                    {c.posterIsVerified ? 'Unverify seller' : 'Verify seller'}
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => setEditing(c)}>
                  <Pencil className="size-3.5" />
                  Edit
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    if (confirm(`Delete listing "${c.title}"? This cannot be undone.`)) {
                      deleteClassified.mutate({ id: c.id });
                    }
                  }}
                >
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>
              </div>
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
          <Button
            variant="outline"
            disabled={page >= data.totalPages}
            onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
          >
            Next
          </Button>
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        {editing && (
          <DialogContent className="max-h-[85vh] w-[92vw] max-w-lg overflow-y-auto rounded-xl bg-card p-6">
            <DialogTitle>Edit {editing.title}</DialogTitle>
            <form
              className="mt-4 flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                updateClassified.mutate({
                  id: editing.id,
                  title: editing.title,
                  category: editing.category,
                  price: editing.price,
                  description: editing.description,
                  status: editing.status,
                });
              }}
            >
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-title">Title</Label>
                <Input
                  id="edit-title"
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label>Category</Label>
                  <Select
                    value={editing.category}
                    onValueChange={(v) => v && setEditing({ ...editing, category: v as Classified['category'] })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CLASSIFIED_CATEGORY_VALUES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Status</Label>
                  <Select
                    value={editing.status}
                    onValueChange={(v) => v && setEditing({ ...editing, status: v as Classified['status'] })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_VALUES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-price">Price (AED)</Label>
                <Input
                  id="edit-price"
                  type="number"
                  min={0}
                  value={editing.price ?? ''}
                  onChange={(e) => setEditing({ ...editing, price: e.target.value ? Number(e.target.value) : null })}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  rows={4}
                />
              </div>

              {updateClassified.error && <p className="text-sm text-error">{updateClassified.error.message}</p>}

              <Button type="submit" disabled={updateClassified.isPending} className="bg-gold text-gold-foreground hover:bg-gold/85">
                {updateClassified.isPending ? 'Saving...' : 'Save changes'}
              </Button>
            </form>
          </DialogContent>
        )}
      </Dialog>

      {viewingFlags && <FraudFlagsDialog listing={viewingFlags} onClose={() => setViewingFlags(null)} />}
    </div>
  );
}
