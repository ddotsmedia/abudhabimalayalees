import { eq } from 'drizzle-orm';
import { db } from '@/server/db';
import { businessGoogleProfile } from '@/server/db/schema';
import { isGmbEnabled } from '@/lib/google-business-profile';

// SEO Phase 4.2 task 4 ("optional") — daily read-back scaffold. Task 4
// is explicitly marked optional in the brief, and there's no real
// Google Business Profile API access to read anything back through
// regardless (see BLOCKERS.md and google-business-profile.ts's own
// reconciliation) — so this is intentionally minimal: it proves the
// recurring-job wiring is real and correctly gated, not a built-out
// reviews/Q&A ingestion pipeline with nowhere real to write the results
// (this schema has no gmb_reviews/gmb_questions table, and adding one
// on spec for data this task can never actually fetch would be
// over-building an explicitly-optional task). A future phase that
// actually has real GMB API access is the right place to design that
// table once real response shapes are known.
export async function recomputeGmbReadback(): Promise<{ configured: boolean; businessesChecked: number }> {
  if (!isGmbEnabled()) {
    // Real early-exit — every environment right now. Logged, not
    // thrown: this is a scheduled background job, not a user-facing
    // call, so "nothing to do yet" is a normal, silent outcome, same
    // posture as review-badges' own nightly job just doing nothing
    // useful on a business with zero reviews.
    return { configured: false, businessesChecked: 0 };
  }

  // Unreachable while isGmbEnabled() is false above. Left as a real,
  // correctly-scoped query (not a stub) so the shape is right the
  // moment this feature is actually enabled — counts connected
  // businesses only; the review/Q&A read-back call is deliberately not
  // written given the "no real table to persist results into" limit
  // documented above and this task's own "optional" framing.
  const rows = await db
    .select({ id: businessGoogleProfile.id })
    .from(businessGoogleProfile)
    .where(eq(businessGoogleProfile.syncStatus, 'connected'));
  return { configured: true, businessesChecked: rows.length };
}
