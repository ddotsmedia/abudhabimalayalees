'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { MessageSquare, ShieldCheck, ThumbsUp, ThumbsDown } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { authClient } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { StarRow } from '@/components/classifieds/classified-rating';
import { RichTextEditor } from '@/components/editor/rich-text-editor';
import { RichTextContent } from '@/components/editor/rich-text-content';
import { queueMutation, isLikelyOfflineError } from '@/lib/offline-queue';
import { useOfflineQueueRetry } from '@/hooks/use-offline-queue-retry';

// Business Directory Phase 1.2 task 3 — owner-only, only on a review
// that's already `approved` (see businesses.respondToReview's own
// server-side gate); shows a plain textarea until a reply exists, then
// the reply itself with no edit affordance (task never asked for one).
function OwnerReplyForm({ reviewId }: { reviewId: string }) {
  const utils = trpc.useUtils();
  const [replyText, setReplyText] = useState('');
  const respond = trpc.businesses.respondToReview.useMutation({
    onSuccess: () => utils.businesses.getReviews.invalidate(),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    respond.mutate({ reviewId, replyText: replyText.trim() });
  };

  return (
    <form onSubmit={onSubmit} className="mt-2 flex flex-col gap-2">
      <Textarea
        value={replyText}
        onChange={(e) => setReplyText(e.target.value.slice(0, 500))}
        placeholder="Reply to this review as the business owner..."
        rows={2}
      />
      <div className="flex items-center justify-between">
        <span className="text-xs text-text-secondary">{replyText.length}/500</span>
        {respond.error && <p className="text-xs text-error">{respond.error.message}</p>}
        <Button type="submit" size="sm" disabled={!replyText.trim() || respond.isPending} className="bg-gold text-gold-foreground hover:bg-gold/85">
          {respond.isPending ? 'Posting...' : 'Post reply'}
        </Button>
      </div>
    </form>
  );
}

// FEATURE: Enhanced Review System — self-contained (owns its own
// mutation), same pattern as BookmarkButton elsewhere in this app.
// Signed-out visitors see the counts but not clickable buttons — voting
// requires an account, same bar as submitting a review itself.
function HelpfulVoteButtons({ reviewId, helpfulCount, unhelpfulCount, myVote, canVote }: { reviewId: string; helpfulCount: number; unhelpfulCount: number; myVote: boolean | null; canVote: boolean }) {
  const utils = trpc.useUtils();
  const toggleVote = trpc.businesses.toggleHelpfulVote.useMutation({
    onSuccess: () => utils.businesses.getReviews.invalidate(),
  });

  return (
    <div className="mt-2 flex items-center gap-3 text-xs text-text-secondary">
      <button
        type="button"
        disabled={!canVote || toggleVote.isPending}
        onClick={() => toggleVote.mutate({ reviewId, isHelpful: true })}
        className={`flex items-center gap-1 rounded-full px-2 py-1 ${myVote === true ? 'bg-gold/15 text-gold-text' : 'hover:bg-muted'} disabled:cursor-default`}
      >
        <ThumbsUp className="size-3.5" strokeWidth={1.75} />
        Helpful{helpfulCount > 0 ? ` (${helpfulCount})` : ''}
      </button>
      <button
        type="button"
        disabled={!canVote || toggleVote.isPending}
        onClick={() => toggleVote.mutate({ reviewId, isHelpful: false })}
        className={`flex items-center gap-1 rounded-full px-2 py-1 ${myVote === false ? 'bg-muted text-foreground' : 'hover:bg-muted'} disabled:cursor-default`}
      >
        <ThumbsDown className="size-3.5" strokeWidth={1.75} />
        {unhelpfulCount > 0 ? `(${unhelpfulCount})` : ''}
      </button>
    </div>
  );
}

type SubmitReviewInput = Parameters<ReturnType<typeof trpc.businesses.submitReview.useMutation>['mutateAsync']>[0];

function SubmitReviewForm({ businessId }: { businessId: string }) {
  const utils = trpc.useUtils();
  const [rating, setRating] = useState(0);
  const [reviewTextHtml, setReviewTextHtml] = useState('');
  const [queuedOffline, setQueuedOffline] = useState(false);
  const submitReview = trpc.businesses.submitReview.useMutation({
    onSuccess: () => {
      utils.businesses.getReviews.invalidate({ businessId });
      setRating(0);
      setReviewTextHtml('');
    },
  });

  // PWA & Rich Text Phase 3 — real offline draft queueing for review
  // submission (the task's own literal named example). Retries queued
  // reviews via this exact mutateAsync call, so a successful retry goes
  // through the same server-side sanitization/moderation path as a
  // normal online submission — no separate "offline review" code path.
  useOfflineQueueRetry<SubmitReviewInput>('review', (payload) => submitReview.mutateAsync(payload));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (rating < 1) return;
    const payload: SubmitReviewInput = { businessId, rating, reviewTextHtml: reviewTextHtml.trim() || undefined };
    try {
      await submitReview.mutateAsync(payload);
    } catch (err) {
      if (isLikelyOfflineError(err)) {
        await queueMutation('review', payload);
        setQueuedOffline(true);
        setRating(0);
        setReviewTextHtml('');
      }
    }
  };

  if (submitReview.isSuccess) {
    return (
      <p className="rounded-lg border border-border bg-background p-3 text-sm text-text-secondary">
        Thanks — your review is submitted and will appear here once it clears moderation.
      </p>
    );
  }

  if (queuedOffline) {
    return (
      <p className="rounded-lg border border-border bg-background p-3 text-sm text-text-secondary">
        You’re offline — your review is saved on this device and will submit automatically once you’re back online.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2">
      <p className="text-sm font-medium text-foreground">Write a review</p>
      <StarRow value={rating} size="size-6" interactive onChange={setRating} />
      <RichTextEditor value={reviewTextHtml} onChange={setReviewTextHtml} maxLength={2000} placeholder="Share your experience with this business (optional)" ariaLabel="Review text" />
      {submitReview.error && !isLikelyOfflineError(submitReview.error) && <p className="text-sm text-error">{submitReview.error.message}</p>}
      <p className="text-sm text-text-secondary">Our team checks every review before it is shown.</p>
      <Button type="submit" size="sm" disabled={rating < 1 || submitReview.isPending} className="w-fit bg-gold text-gold-foreground hover:bg-gold/85">
        {submitReview.isPending ? 'Submitting...' : 'Submit review'}
      </Button>
    </form>
  );
}

// Task 4 — "/business-directory/[id] approved reviews only": `getReviews`
// itself already filters server-side, so every row rendered here is
// approved by construction.
export function BusinessReviewsSection({ businessId, businessOwnerId }: { businessId: string; businessOwnerId: string | null }) {
  const { data: session } = authClient.useSession();
  const { data: reviews, isLoading } = trpc.businesses.getReviews.useQuery({ businessId });

  const viewerId = session?.user?.id ?? null;
  const isOwner = !!viewerId && viewerId === businessOwnerId;

  return (
    <div className="mt-4 rounded-lg border border-border bg-card p-6">
      <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-foreground">
        <MessageSquare className="size-5 text-gold" strokeWidth={1.75} />
        Reviews
      </h2>

      <div className="mt-4 flex flex-col gap-4">
        {isLoading ? (
          // SEO Phase 6.1 task 3 -- was plain text ("Loading reviews...")
          // with no reserved height, so real review cards mounting after
          // load shifted every section below (Owner reply form, etc.).
          <>
            <Skeleton className="h-20 rounded-lg" />
            <Skeleton className="h-20 rounded-lg" />
          </>
        ) : !reviews || reviews.length === 0 ? (
          <p className="text-sm text-text-secondary">No reviews yet.</p>
        ) : (
          reviews.map((r) => (
            <div key={r.id} className="rounded-lg border border-border bg-background p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                  {r.reviewerName}
                  {/* FEATURE: Enhanced Review System — real signal, computed
                      server-side from a completed service booking, never
                      self-reported. */}
                  {r.isVerifiedBooking && (
                    <span className="flex items-center gap-0.5 rounded-full bg-gold/15 px-1.5 py-0.5 text-[10px] font-medium text-gold-text">
                      <ShieldCheck className="size-2.5" strokeWidth={2} />
                      Verified booking
                    </span>
                  )}
                </span>
                <StarRow value={r.rating} />
              </div>
              {r.reviewTextHtml ? (
                <RichTextContent html={r.reviewTextHtml} className="mt-1.5 text-sm text-foreground/90" />
              ) : (
                r.reviewText && <p className="mt-1.5 text-sm text-foreground/90">{r.reviewText}</p>
              )}
              <p className="mt-1 text-xs text-text-secondary">{new Date(r.createdAt).toLocaleDateString('en-GB')}</p>
              <HelpfulVoteButtons reviewId={r.id} helpfulCount={r.helpfulCount} unhelpfulCount={r.unhelpfulCount} myVote={r.myVote} canVote={!!viewerId} />

              {r.ownerReplyText ? (
                <div className="mt-2 rounded-lg bg-gold/10 p-3">
                  <p className="text-xs font-medium text-gold-text">Business response</p>
                  <p className="mt-1 text-sm text-foreground/90">{r.ownerReplyText}</p>
                </div>
              ) : (
                isOwner && <OwnerReplyForm reviewId={r.id} />
              )}
            </div>
          ))
        )}
      </div>

      <div className="mt-6 border-t border-border pt-4">
        {isOwner ? null : !viewerId ? (
          <p className="text-sm text-text-secondary">
            <Link href={`/login?redirect=/business-directory/${businessId}`} className="inline-flex min-h-11 items-center text-gold hover:underline">
              Sign in
            </Link>{' '}
            to leave a review.
          </p>
        ) : (
          <SubmitReviewForm businessId={businessId} />
        )}
      </div>
    </div>
  );
}
