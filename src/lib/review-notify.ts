import { eq } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { businesses, businessReviews, members, user } from '@/server/db/schema';
import { sendNotification } from '@/lib/notifications';

/** Tells the business owner about a review. Only call this once an admin has approved it. */
export async function notifyOwnerOfReview(db: typeof Db, reviewId: string): Promise<void> {
  try {
    const [r] = await db
      .select({ rating: businessReviews.rating, text: businessReviews.reviewText, businessId: businesses.id, business: businesses.name, ownerMember: members.id, reviewer: user.name })
      .from(businessReviews)
      .innerJoin(businesses, eq(businesses.id, businessReviews.businessId))
      .innerJoin(members, eq(members.userId, businesses.ownerId))
      .innerJoin(user, eq(user.id, businessReviews.reviewerId))
      .where(eq(businessReviews.id, reviewId))
      .limit(1);
    if (!r) return;
    await sendNotification(db, { memberId: r.ownerMember, type: 'review', actorName: r.reviewer, title: `${r.reviewer} left a ${r.rating}-star review on ${r.business}`, content: r.text, link: `/business-directory/${r.businessId}` });
  } catch (err) {
    // The approval is saved already; a failed notice must not make it look unsaved.
    console.error('Review notice failed:', err instanceof Error ? err.message : 'unknown error');
  }
}
