'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Star, ChevronDown } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Skeleton } from '@/components/ui/skeleton';

// Classifieds Phase 8.2 — "breakdown tooltip" (task 4) is implemented as
// a click-to-reveal disclosure rather than a hover tooltip: this app has
// no Tooltip UI primitive yet, and a hover-only interaction doesn't work
// on touch devices at all — same reasoning as ClassifiedsBrowser's
// existing "Advanced filters" disclosure toggle, reused here rather than
// introducing a new UI primitive for one badge. See BLOCKERS.md.
export function SellerPerformanceCard({ sellerId, hideProfileLink }: { sellerId: string; hideProfileLink?: boolean }) {
  const { data, isLoading } = trpc.classifieds.getSellerPerformance.useQuery({ sellerId });
  const [open, setOpen] = useState(false);

  // SEO Phase 6.1 task 3 -- was a single `isLoading || !data` early
  // return, so this card (and everything below it, e.g. ClassifiedRating)
  // shifted down the instant the query resolved. Reserve space during the
  // real loading window; `!data` post-load (no track record row exists at
  // all) is a genuine "nothing to show" case, not a loading flicker, so
  // that one still collapses to null.
  if (isLoading) return <Skeleton className="h-14 rounded-lg" />;
  if (!data) return null;

  const hasTrackRecord = data.totalRatings > 0 || data.totalSales > 0;

  return (
    <div className="flex flex-col gap-2 border-t border-border pt-4">
      {hasTrackRecord ? (
        <>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="flex w-full items-center justify-between gap-2 text-left"
          >
            <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
              <Star className="size-4 fill-gold text-gold" strokeWidth={1.5} />
              {data.isTrusted ? 'Trusted Seller' : 'Seller Score'} {data.score}/100
            </span>
            <ChevronDown className={`size-4 shrink-0 text-text-secondary transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
          {open && (
            <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-muted p-3 text-xs text-text-secondary">
              <div className="flex items-center justify-between">
                <span>Average rating</span>
                <span>{data.totalRatings > 0 ? `${data.avgRating.toFixed(1)}/5 (${data.totalRatings})` : 'No ratings yet'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Completion rate</span>
                <span>{data.totalSales > 0 ? `${Math.round(data.completionRate)}%` : 'No sales yet'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Repeat buyers</span>
                <span>{data.repeatBuyerCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Response time</span>
                <span>Not tracked yet</span>
              </div>
              <p className="pt-1 text-[0.7rem] text-text-secondary/80">
                Out of a max of {data.maxAchievableScore}/100 today — response-time tracking isn&apos;t available yet.
              </p>
            </div>
          )}
        </>
      ) : (
        <p className="text-sm text-text-secondary">New seller — no performance history yet.</p>
      )}
      {!hideProfileLink && (
        <Link href={`/classifieds/seller/${sellerId}`} className="inline-flex min-h-11 items-center w-fit text-xs font-medium text-gold hover:underline">
          View seller profile
        </Link>
      )}
    </div>
  );
}
