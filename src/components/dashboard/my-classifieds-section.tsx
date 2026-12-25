'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Tag, Pencil, Trash2, CheckCircle2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CLASSIFIED_CATEGORY_LABELS, CLASSIFIED_CATEGORY_VALUES, formatPrice } from '@/components/classifieds/classified-constants';

type MyClassified = {
  id: string;
  title: string;
  category: (typeof CLASSIFIED_CATEGORY_VALUES)[number];
  price: number | null;
  description: string;
  uaeArea: string;
  contactPhone: string;
  status: 'active' | 'sold' | 'expired';
  expiresAt: string | Date;
  needsReview: boolean;
};

// The DB status column doesn't flip to 'expired' on its own (no cron —
// see BLOCKERS.md's Classifieds entry); derive the display state from
// expiresAt so the dashboard shows the truth rather than a stale
// 'active' for a listing that's actually timed out.
function displayStatus(item: MyClassified): 'active' | 'sold' | 'expired' | 'waiting' | 'refused' {
  if (item.status === 'sold') return 'sold';
  if (item.needsReview) return item.status === 'expired' ? 'refused' : 'waiting';
  if (new Date(item.expiresAt) < new Date()) return 'expired';
  return 'active';
}

const STATUS_LABELS: Record<string, string> = { waiting: 'Waiting for approval', refused: 'Not approved', active: 'Active', sold: 'Sold', expired: 'Expired' };

export function MyClassifiedsSection() {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.classifieds.myListings.useQuery();
  const [editing, setEditing] = useState<MyClassified | null>(null);

  const updateItem = trpc.classifieds.update.useMutation({
    onSuccess: () => {
      utils.classifieds.myListings.invalidate();
      setEditing(null);
    },
  });
  const markSold = trpc.classifieds.markSold.useMutation({
    onSuccess: () => utils.classifieds.myListings.invalidate(),
  });
  const deleteItem = trpc.classifieds.delete.useMutation({
    onSuccess: () => utils.classifieds.myListings.invalidate(),
  });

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
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <Tag className="size-10 text-text-secondary" strokeWidth={1.5} />
        <p className="text-text-secondary">You haven&apos;t posted any classifieds yet.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button render={<Link href="/classifieds/new" />} className="bg-gold text-gold-foreground hover:bg-gold/85">
            Post a classified
          </Button>
          <Button variant="outline" render={<Link href="/classifieds/bulk" />}>
            Bulk upload
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="mb-2 flex justify-end">
        <Button variant="outline" size="sm" render={<Link href="/classifieds/bulk" />}>
          Bulk upload
        </Button>
      </div>
      <div className="flex flex-col gap-2">
        {data.map((item) => {
          const status = displayStatus(item);
          const price = formatPrice(item.price);
          return (
            <div
              key={item.id}
              className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">
                  {item.title} {price && <span className="text-gold">· {price}</span>}
                </p>
                <p className="truncate text-sm text-text-secondary">
                  {CLASSIFIED_CATEGORY_LABELS[item.category] ?? item.category} · {item.uaeArea} ·{' '}
                  <span className={status === 'active' ? 'text-gold' : ''}>{STATUS_LABELS[status]}</span>
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Button variant="outline" size="sm" render={<Link href={`/classifieds/${item.id}`} />}>
                  View
                </Button>
                <Button variant="outline" size="sm" onClick={() => setEditing(item)}>
                  <Pencil className="size-3.5" />
                  Edit
                </Button>
                {status === 'active' && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={markSold.isPending}
                    onClick={() => markSold.mutate({ id: item.id })}
                  >
                    <CheckCircle2 className="size-3.5" />
                    Mark sold
                  </Button>
                )}
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    if (confirm(`Delete "${item.title}"? This cannot be undone.`)) {
                      deleteItem.mutate({ id: item.id });
                    }
                  }}
                >
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        {editing && (
          <DialogContent className="max-h-[85vh] w-[92vw] max-w-lg overflow-y-auto rounded-xl bg-card p-6">
            <DialogTitle>Edit {editing.title}</DialogTitle>
            <form
              className="mt-4 flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                updateItem.mutate({
                  id: editing.id,
                  title: editing.title,
                  category: editing.category,
                  price: editing.price,
                  description: editing.description,
                  contactPhone: editing.contactPhone,
                });
              }}
            >
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="d-title">Title</Label>
                <Input id="d-title" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} required />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label>Category</Label>
                  <Select value={editing.category} onValueChange={(v) => v && setEditing({ ...editing, category: v as MyClassified['category'] })}>
                    <SelectTrigger aria-label="Category" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CLASSIFIED_CATEGORY_VALUES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {CLASSIFIED_CATEGORY_LABELS[c]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="d-price">Price (AED)</Label>
                  <Input
                    id="d-price"
                    type="number"
                    min={0}
                    value={editing.price ?? ''}
                    onChange={(e) => setEditing({ ...editing, price: e.target.value ? Number(e.target.value) : null })}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="d-contact">Contact phone</Label>
                <Input id="d-contact" value={editing.contactPhone} onChange={(e) => setEditing({ ...editing, contactPhone: e.target.value })} required />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="d-description">Description</Label>
                <Textarea
                  id="d-description"
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  rows={5}
                />
              </div>

              {updateItem.error && <p className="text-sm text-error">{updateItem.error.message}</p>}

              <Button type="submit" disabled={updateItem.isPending} className="bg-gold text-gold-foreground hover:bg-gold/85">
                {updateItem.isPending ? 'Saving...' : 'Save changes'}
              </Button>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
