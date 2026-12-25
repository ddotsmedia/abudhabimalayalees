'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// Classifieds Phase 9.2 — resolving "who bought it?" from Phase 9.1's
// own conversations (this app has no checkout flow to source a buyer
// from otherwise) so `markSold` can create a real transaction record.
// Only expands into a picker when there's real ambiguity (2+ buyers
// messaged this listing) — 0 or 1 conversations need no extra tap.
export function MarkSoldButton({ id }: { id: string }) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [done, setDone] = useState(false);
  const [buyerId, setBuyerId] = useState('');
  const { data: buyers, isLoading } = trpc.classifieds.getListingBuyers.useQuery({ id }, { enabled: expanded });
  const markSold = trpc.classifieds.markSold.useMutation({
    onSuccess: () => {
      setDone(true);
      router.refresh();
    },
  });

  if (done) {
    return (
      <span className="flex items-center gap-1.5 text-sm text-text-secondary">
        <CheckCircle2 className="size-4 text-gold" />
        Marked as sold
      </span>
    );
  }

  if (!expanded) {
    return (
      <Button variant="outline" onClick={() => setExpanded(true)}>
        Mark as sold
      </Button>
    );
  }

  const confirmAndSubmit = () => {
    if (!confirm('Mark this listing as sold? It will no longer show up in search.')) return;
    markSold.mutate({ id, buyerId: buyers?.length === 1 ? buyers[0].buyerId : buyerId || undefined });
  };

  return (
    <div className="flex flex-col gap-2">
      {isLoading ? (
        <Skeleton className="h-9 w-full rounded-lg" />
      ) : !buyers || buyers.length === 0 ? (
        <p className="text-sm text-text-secondary">
          No in-app conversations found for this listing — it&apos;ll be marked sold without a linked transaction.
        </p>
      ) : buyers.length === 1 ? (
        <p className="text-sm text-text-secondary">
          Sold to <span className="font-medium text-foreground">{buyers[0].buyerName}</span>?
        </p>
      ) : (
        <div className="flex flex-col gap-1.5">
          <Label>Who bought it?</Label>
          <Select value={buyerId} onValueChange={(v) => setBuyerId(v ?? '')}>
            <SelectTrigger aria-label="Who bought it?" className="h-10 w-full">
              <SelectValue placeholder="Choose a buyer" />
            </SelectTrigger>
            <SelectContent>
              {buyers.map((b) => (
                <SelectItem key={b.buyerId} value={b.buyerId}>
                  {b.buyerName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="flex gap-2">
        <Button
          disabled={markSold.isPending || isLoading || (!!buyers && buyers.length > 1 && !buyerId)}
          onClick={confirmAndSubmit}
        >
          {markSold.isPending ? 'Updating...' : 'Confirm sold'}
        </Button>
        <Button variant="ghost" onClick={() => setExpanded(false)} disabled={markSold.isPending}>
          Cancel
        </Button>
      </div>
      {markSold.error && <p className="text-sm text-error">{markSold.error.message}</p>}
    </div>
  );
}
