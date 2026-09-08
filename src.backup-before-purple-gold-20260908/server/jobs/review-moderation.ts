import { and, eq, lt } from 'drizzle-orm';
import { db } from '@/server/db';
import { businessReviews } from '@/server/db/schema';
import { reviewModerationQueue } from '@/server/jobs/queue';
import { LOW_RISK_THRESHOLD } from '@/lib/review-spam-detection';

const AUTO_APPROVE_DELAY_MS = 2 * 60 * 60 * 1000;

// Business Directory Phase 1.2 task 5 — enqueued once, right after a
// low-risk review is created (see businesses.submitReview). Stable
// per-review jobId makes a duplicate enqueue a no-op, same pattern as
// Registration Phase 8.5's signup campaigns — and for the same reason
// learned the hard way there: BullMQ rejects a custom jobId containing
// `:` ("Custom Id cannot contain :"), so `-` is the separator, not `:`.
export async function enqueueAutoApprove(reviewId: string): Promise<void> {
  await reviewModerationQueue.add('auto_approve', { reviewId }, { jobId: `auto-approve-${reviewId}`, delay: AUTO_APPROVE_DELAY_MS });
}

// Only flips a review that is *still* pending and *still* low-risk two
// hours later — if an admin already acted (approved/rejected/flagged) in
// that window, this is a no-op rather than overriding their decision.
// `reviewedByAdminId` stays null: this is a system action, not an
// admin's, and `admin.getModeratedReviews` can tell the two apart.
export async function autoApproveReview(reviewId: string): Promise<{ approved: boolean }> {
  const [updated] = await db
    .update(businessReviews)
    .set({ moderationStatus: 'approved', reviewedAt: new Date() })
    .where(and(eq(businessReviews.id, reviewId), eq(businessReviews.moderationStatus, 'pending'), lt(businessReviews.riskScore, LOW_RISK_THRESHOLD)))
    .returning({ id: businessReviews.id });

  return { approved: !!updated };
}
