import { and, count, eq, inArray, isNotNull, ne, sql } from 'drizzle-orm';
import type { db as dbInstance } from '@/server/db';
import { classifieds, transactions, photoHashes, fraudFlags, user } from '@/server/db/schema';
import type { CLASSIFIED_CATEGORY_VALUES } from '@/server/db/schema/enums';
import { checkRateLimit } from '@/lib/rate-limit';
import { sendEmail } from '@/lib/email';

// Task 2c's own examples, plus a few equally standard marketplace-scam
// phrases — not an exhaustive list (no such list ever is), just the
// literal brief plus obvious neighbors of the same pattern. Matched as
// plain substrings against lowercased title+description — no NLP/AI
// model involved despite this phase's own title ("AI flags suspicious
// listings"): a keyword match is the actual, literal mechanism task 2c
// specifies, and this app has no LLM-calling infrastructure to spend a
// live API call per listing post on. See BLOCKERS.md.
const SCAM_KEYWORDS = [
  'urgent',
  'verify payment',
  'wire transfer',
  'western union',
  'moneygram',
  'money gram',
  'send a deposit',
  'no questions asked',
  'act fast',
  'cash app only',
  'gift card',
];

const RISK_SCORES = {
  new_seller_high_price: 30,
  duplicate_photos: 40,
  scam_keywords: 20,
  too_many_edits: 15,
} as const;

// Task 4's own literal threshold.
const HIGH_RISK_THRESHOLD = 70;
// A seller needs 3+ completed sales (Classifieds Phase 9.2's own
// `transactions`) before their price is trusted without comparison.
const NEW_SELLER_SALES_THRESHOLD = 3;
// The category median needs a real sample to mean anything — fewer than
// this many *other* active, priced listings in the same category and
// the check is skipped outright rather than comparing against a
// meaningless 1- or 2-listing "median."
const MIN_LISTINGS_FOR_MEDIAN = 3;

export function riskLevel(score: number): 'red' | 'yellow' | 'green' {
  if (score > 60) return 'red';
  if (score >= 40) return 'yellow';
  return 'green';
}

function median(sortedAsc: number[]): number {
  if (sortedAsc.length === 0) return 0;
  const mid = Math.floor(sortedAsc.length / 2);
  return sortedAsc.length % 2 === 0 ? (sortedAsc[mid - 1] + sortedAsc[mid]) / 2 : sortedAsc[mid];
}

export async function getTotalRiskScore(db: typeof dbInstance, listingId: string): Promise<number> {
  const [row] = await db
    .select({ total: sql<number>`coalesce(sum(${fraudFlags.riskScore}), 0)` })
    .from(fraudFlags)
    .where(eq(fraudFlags.listingId, listingId));
  return Math.min(100, Number(row?.total ?? 0));
}

async function upsertFlag(db: typeof dbInstance, listingId: string, flagType: keyof typeof RISK_SCORES, riskScore: number) {
  await db
    .insert(fraudFlags)
    .values({ listingId, flagType, riskScore, manualReviewNeeded: true })
    .onConflictDoUpdate({
      target: [fraudFlags.listingId, fraudFlags.flagType],
      set: { riskScore, flaggedAt: new Date(), manualReviewNeeded: true },
    });
}

// Task 5 — admin notification when total risk clears 70. Queries
// `user.role = 'admin'` directly (this app has no separate "admin
// notification list" anywhere) and sends to every admin found; a no-op
// if there are none. Uses the existing sendEmail stub (Resend, or a
// console.log if unconfigured) — same posture as every other
// notification email in this app.
async function notifyAdminsOfHighRisk(db: typeof dbInstance, listingId: string, listingTitle: string, totalRisk: number) {
  const admins = await db.select({ email: user.email }).from(user).where(eq(user.role, 'admin'));
  if (admins.length === 0) return;
  const reviewUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://abudhabimalayalees.com'}/admin/classifieds`;
  const html = `<p>A classifieds listing was flagged with a risk score of <strong>${totalRisk}/100</strong> and is hidden from public search pending review.</p><p><strong>${listingTitle}</strong></p><p><a href="${reviewUrl}">Review in the admin panel</a></p>`;
  for (const admin of admins) {
    if (admin.email) await sendEmail({ to: admin.email, subject: `High-risk classifieds listing flagged (${totalRisk}/100)`, html });
  }
}

async function applyTriggeredFlags(
  db: typeof dbInstance,
  listingId: string,
  listingTitle: string,
  triggered: { flagType: keyof typeof RISK_SCORES; riskScore: number }[]
) {
  if (triggered.length === 0) return;
  for (const flag of triggered) {
    await upsertFlag(db, listingId, flag.flagType, flag.riskScore);
  }

  const totalRisk = await getTotalRiskScore(db, listingId);
  if (totalRisk > HIGH_RISK_THRESHOLD) {
    await db.update(classifieds).set({ needsReview: true }).where(eq(classifieds.id, listingId));
    await notifyAdminsOfHighRisk(db, listingId, listingTitle, totalRisk);
  }
}

// Called once, right after `classifieds.create` inserts a new listing —
// the three checks that only make sense at creation time (this app has
// no photo-editing/re-upload path on `update`, so duplicate_photos and
// the keyword scan never need to re-run later; new_seller_high_price is
// a point-in-time judgment about the posting itself).
export async function runCreateTimeFraudChecks(
  db: typeof dbInstance,
  listing: {
    id: string;
    posterId: string;
    category: (typeof CLASSIFIED_CATEGORY_VALUES)[number];
    price: number | null;
    title: string;
    description: string;
  },
  photoContentHashes: string[]
): Promise<void> {
  const triggered: { flagType: keyof typeof RISK_SCORES; riskScore: number }[] = [];

  // (a) new_seller_high_price
  const [salesRow] = await db
    .select({ salesCount: count() })
    .from(transactions)
    .where(and(eq(transactions.sellerId, listing.posterId), eq(transactions.status, 'completed')));
  const isNewSeller = (salesRow?.salesCount ?? 0) < NEW_SELLER_SALES_THRESHOLD;

  if (isNewSeller && listing.price != null) {
    // Excludes already-flagged (needsReview) listings from the baseline
    // too — a hidden, possibly-fraudulent high price shouldn't skew the
    // median future listings get compared against.
    const otherActive = await db
      .select({ price: classifieds.price })
      .from(classifieds)
      .where(
        and(
          eq(classifieds.category, listing.category),
          eq(classifieds.status, 'active'),
          eq(classifieds.needsReview, false),
          isNotNull(classifieds.price),
          ne(classifieds.id, listing.id)
        )
      );
    const prices = otherActive.map((r) => r.price!).sort((a, b) => a - b);
    if (prices.length >= MIN_LISTINGS_FOR_MEDIAN) {
      const categoryMedian = median(prices);
      if (categoryMedian > 0 && listing.price > categoryMedian * 2) {
        triggered.push({ flagType: 'new_seller_high_price', riskScore: RISK_SCORES.new_seller_high_price });
      }
    }
  }

  // (b) duplicate_photos — content-hash match against any OTHER listing's photos.
  if (photoContentHashes.length > 0) {
    const matches = await db
      .select({ listingId: photoHashes.listingId })
      .from(photoHashes)
      .where(and(inArray(photoHashes.hash, photoContentHashes), ne(photoHashes.listingId, listing.id)))
      .limit(1);
    if (matches.length > 0) {
      triggered.push({ flagType: 'duplicate_photos', riskScore: RISK_SCORES.duplicate_photos });
    }
    // Indexed after the check above, not before — so this listing's own
    // photos can never match against themselves.
    await db.insert(photoHashes).values(photoContentHashes.map((hash) => ({ hash, listingId: listing.id })));
  }

  // (c) scam_keywords
  const combinedText = `${listing.title} ${listing.description}`.toLowerCase();
  if (SCAM_KEYWORDS.some((keyword) => combinedText.includes(keyword))) {
    triggered.push({ flagType: 'scam_keywords', riskScore: RISK_SCORES.scam_keywords });
  }

  await applyTriggeredFlags(db, listing.id, listing.title, triggered);
}

// Called from `classifieds.update` — task 2d's "edited >5 times in
// 24h." Reuses `checkRateLimit` as a pure counter (not to block the
// edit itself, which should always succeed): the same atomic
// INCRBY+EXPIRE Lua script this app already uses for real rate limits
// is exactly the "count events in a rolling window" primitive this
// check needs, so this deliberately isn't a second implementation of
// the same thing. `!allowed` here just means "this edit pushed the
// count past 5," not "reject the request."
export async function checkEditFrequency(db: typeof dbInstance, listingId: string, listingTitle: string): Promise<void> {
  const EDIT_LIMIT = 5;
  const EDIT_WINDOW_SECONDS = 24 * 60 * 60;
  const result = await checkRateLimit(`fraud:edit-count:${listingId}`, EDIT_LIMIT, EDIT_WINDOW_SECONDS);
  if (!result.allowed) {
    await applyTriggeredFlags(db, listingId, listingTitle, [{ flagType: 'too_many_edits', riskScore: RISK_SCORES.too_many_edits }]);
  }
}
