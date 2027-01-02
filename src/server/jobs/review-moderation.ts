/**
 * Low-risk reviews used to approve themselves after two hours. Since 25 Dec 2026 an admin approves every review.
 * The worker stays only so that timers set before that day end without doing anything.
 */
export async function autoApproveReview(_reviewId: string): Promise<{ approved: boolean }> {
  return { approved: false };
}
