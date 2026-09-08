import { and, eq, gte, sql } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import { businessReviews } from '@/server/db/schema';

const SPAM_KEYWORDS = ['viagra', 'casino', 'lottery', 'forex', 'crypto', 'click here', 'guaranteed profit', 'work from home'];

export const LOW_RISK_THRESHOLD = 30;
export const HIGH_RISK_THRESHOLD = 60;

type RiskReason = { code: 'new_account' | 'spam_keywords' | 'daily_flood' | 'duplicate_text'; weight: number; label: string };

// Business Directory Phase 1.2 task 2 — task 2(a) as literally specified
// ("reviewer has 0 transactions with business = spam risk +50") has no
// real signal to check against: this app has no booking/purchase/
// checkout concept for businesses anywhere in this schema (unlike
// classifieds, which gained a real buyer/seller `transactions` table in
// Classifieds Phase 9.2) — a business directory listing is contact info,
// not a marketplace item a reviewer could transact through. Substituted
// with a different, real anti-spam signal at the same +50 weight: the
// reviewer's account being brand new (<24h old) at review time, a
// standard heuristic for fake/incentivized reviews. See BLOCKERS.md.
export async function computeReviewRiskScore(
  db: typeof Db,
  params: { reviewerId: string; reviewText: string | null | undefined; reviewerCreatedAt: Date }
): Promise<{ score: number; reasons: RiskReason[] }> {
  const reasons: RiskReason[] = [];
  const now = new Date();

  if (now.getTime() - params.reviewerCreatedAt.getTime() < 24 * 60 * 60 * 1000) {
    reasons.push({ code: 'new_account', weight: 50, label: 'Reviewer account created within the last 24h' });
  }

  const text = (params.reviewText ?? '').toLowerCase();
  if (SPAM_KEYWORDS.some((kw) => text.includes(kw))) {
    reasons.push({ code: 'spam_keywords', weight: 40, label: 'Review text contains spam keywords' });
  }

  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const [todaysRow] = await db
    .select({ total: sql<number>`count(*)` })
    .from(businessReviews)
    .where(and(eq(businessReviews.reviewerId, params.reviewerId), gte(businessReviews.createdAt, todayStart)));
  const todaysCount = Number(todaysRow?.total ?? 0);
  if (todaysCount > 5) {
    reasons.push({ code: 'daily_flood', weight: 30, label: `Reviewer already posted ${todaysCount} reviews today` });
  }

  if (params.reviewText && params.reviewText.trim().length > 0) {
    const [dup] = await db.select({ id: businessReviews.id }).from(businessReviews).where(eq(businessReviews.reviewText, params.reviewText)).limit(1);
    if (dup) reasons.push({ code: 'duplicate_text', weight: 50, label: 'Identical text to an existing review' });
  }

  const score = reasons.reduce((sum, r) => sum + r.weight, 0);
  return { score, reasons };
}

// Priority order for picking a single `flaggedReason` enum value when
// more than one rule triggers at once — duplicate text is the strongest
// "this isn't a genuine independent review" signal, ahead of account
// age; keyword spam and posting-frequency both map to 'spam' itself.
// 'inappropriate'/'competitor' are never set by auto-detection — they're
// judgment calls only an admin can make (see admin.rejectReview).
export function pickFlaggedReason(reasons: RiskReason[]): 'spam' | 'fake' | null {
  if (reasons.some((r) => r.code === 'duplicate_text')) return 'fake';
  if (reasons.some((r) => r.code === 'new_account')) return 'fake';
  if (reasons.some((r) => r.code === 'spam_keywords' || r.code === 'daily_flood')) return 'spam';
  return null;
}

export function formatModerationNotes(reasons: RiskReason[], score: number): string {
  if (reasons.length === 0) return `No spam signals detected. Risk score: 0.`;
  return `Auto-detected: ${reasons.map((r) => `${r.label} (+${r.weight})`).join('; ')}. Risk score: ${score}.`;
}
