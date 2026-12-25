'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Star } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { authClient } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';

// Exported for reuse by the seller reviews list (Classifieds Phase
// 8.2, /classifieds/seller/[id]) — same star-rendering logic, not
// duplicated.
export function StarRow({
  value,
  size = 'size-4',
  interactive,
  onChange,
}: {
  value: number;
  size?: string;
  interactive?: boolean;
  onChange?: (rating: number) => void;
}) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={!interactive}
          onClick={() => onChange?.(n)}
          className={interactive ? 'grid min-h-11 min-w-10 cursor-pointer place-items-center' : 'cursor-default'}
          aria-label={interactive ? `Rate ${n} star${n > 1 ? 's' : ''}` : undefined}
        >
          <Star className={`${size} ${n <= value ? 'fill-gold text-gold' : 'text-border'}`} strokeWidth={1.5} />
        </button>
      ))}
    </div>
  );
}

// A form that only ever mounts once `getListingRating` has resolved
// (see the outer ClassifiedRating below) — initializes its rating/text
// state directly from the query's `myRating` at mount time instead of
// syncing via a useEffect, same restructuring this codebase's
// eslint-plugin-react-hooks config forced on the Profile edit page
// (BLOCKERS.md #92): a setState call inside an effect is flagged as a
// cascading-render anti-pattern, and there's no need for one here since
// `myRating` is already available by the time this component exists.
function ReviewForm({
  listingId,
  myRating,
}: {
  listingId: string;
  myRating: { rating: number; reviewText: string | null } | null;
}) {
  const utils = trpc.useUtils();
  const [rating, setRating] = useState(myRating?.rating ?? 0);
  const [reviewText, setReviewText] = useState(myRating?.reviewText ?? '');

  const addRating = trpc.classifieds.addRating.useMutation({
    onSuccess: () => utils.classifieds.getListingRating.invalidate({ listingId }),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (rating < 1) return;
    addRating.mutate({ listingId, rating, reviewText: reviewText.trim() || undefined });
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2">
      <p className="text-sm font-medium text-foreground">{myRating ? 'Update your review' : 'Add a review'}</p>
      <StarRow value={rating} size="size-6" interactive onChange={setRating} />
      <Textarea
        value={reviewText}
        onChange={(e) => setReviewText(e.target.value)}
        placeholder="Optional — share your experience with this seller"
        rows={3}
      />
      {addRating.error && <p className="text-sm text-error">{addRating.error.message}</p>}
      <Button
        type="submit"
        size="sm"
        disabled={rating < 1 || addRating.isPending}
        className="w-fit bg-gold text-gold-foreground hover:bg-gold/85"
      >
        {addRating.isPending ? 'Saving...' : myRating ? 'Update review' : 'Submit review'}
      </Button>
    </form>
  );
}

// Not the listing owner (blocked server-side too, see
// classifieds.addRating) — signed-in visitors only, form is an upsert
// so a repeat visitor sees and can edit their own prior rating.
export function ClassifiedRating({ listingId, isOwner }: { listingId: string; isOwner: boolean }) {
  const { data: session } = authClient.useSession();
  const { data: ratingData, isLoading } = trpc.classifieds.getListingRating.useQuery({ listingId });

  // SEO Phase 6.1 task 3 -- was `return null` during load, then real
  // content appeared and pushed the page footer down; this component
  // always renders something once loaded (no "nothing to show" case),
  // so reserving space here has no downside.
  if (isLoading) return <Skeleton className="h-24 rounded-lg" />;

  return (
    <div className="flex flex-col gap-4 border-t border-border pt-4">
      <div className="flex items-center gap-2">
        <StarRow value={Math.round(ratingData?.average ?? 0)} size="size-5" />
        {ratingData?.average != null ? (
          <span className="text-sm text-text-secondary">
            {ratingData.average.toFixed(1)} ({ratingData.count} review{ratingData.count === 1 ? '' : 's'})
          </span>
        ) : (
          <span className="text-sm text-text-secondary">No reviews yet</span>
        )}
      </div>

      {isOwner ? null : !session?.user ? (
        <p className="text-sm text-text-secondary">
          <Link href={`/login?redirect=/classifieds/${listingId}`} className="inline-flex min-h-11 items-center text-gold hover:underline">
            Sign in
          </Link>{' '}
          to leave a review.
        </p>
      ) : (
        <ReviewForm listingId={listingId} myRating={ratingData?.myRating ?? null} />
      )}
    </div>
  );
}
