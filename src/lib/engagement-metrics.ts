import { and, eq, gte, or, sql, count } from 'drizzle-orm';
import type { db as Db } from '@/server/db';
import {
  members,
  user,
  memberViewLog,
  jobApplicationClicks,
  conversations,
  classifieds,
  profileEngagementMetrics,
} from '@/server/db/schema';
import type { CHURN_RISK_VALUES } from '@/server/db/schema/enums';

// Profile Enhancement Phase 1.5 task 2 — the brief's own literal
// weights. "connections" is scored as `conversationsStarted` (see
// profile-engagement-metrics.ts for why) at the brief's own
// connections weight (3).
const WEIGHTS = { profileViews: 5, conversations: 3, jobsApplied: 2, classifiedsViews: 1 } as const;

// Task 2's "then apply 7-day decay" — read as an exponential recency
// decay on the whole weighted sum (half-life 7 days) keyed off
// `last_login`, not a second windowing pass on the inputs (those
// already have their own 30-day windows, computed separately below).
// This is what makes the score reflect CURRENT engagement rather than
// staying permanently high for someone who was active once and never
// came back — the same signal task 3's churn check needs anyway. A
// member with no known `lastLoginAt` (no session-create hook existed
// before this phase — see auth.ts) decays fully to 0: an account with
// zero recorded logins is, by definition, not currently engaged. See
// BLOCKERS.md.
const DECAY_HALF_LIFE_DAYS = 7;

export type ChurnRisk = (typeof CHURN_RISK_VALUES)[number];

export type EngagementInputs = {
  profileViews30d: number;
  conversationsStarted: number;
  jobsApplied: number;
  classifiedsViews: number;
  lastLogin: Date | null;
};

export function daysSince(date: Date | null, now: Date): number | null {
  if (!date) return null;
  return Math.max(0, (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
}

export function computeEngagementScore(inputs: EngagementInputs, now: Date = new Date()): number {
  const raw =
    inputs.profileViews30d * WEIGHTS.profileViews +
    inputs.conversationsStarted * WEIGHTS.conversations +
    inputs.jobsApplied * WEIGHTS.jobsApplied +
    inputs.classifiedsViews * WEIGHTS.classifiedsViews;

  const days = daysSince(inputs.lastLogin, now);
  const decayFactor = days === null ? 0 : Math.pow(0.5, days / DECAY_HALF_LIFE_DAYS);

  return Math.max(0, Math.min(100, Math.round(raw * decayFactor)));
}

// Task 3's own literal high-risk rule: last_login >60 days AND score
// <30. Medium/low weren't specified by the brief — extrapolated using
// the same two signals at proportionally softer thresholds (30 days /
// <50 score), disclosed here rather than silently invented. See
// BLOCKERS.md.
export function computeChurnRisk(engagementScore: number, lastLogin: Date | null, now: Date = new Date()): ChurnRisk {
  const days = daysSince(lastLogin, now);
  const staleFor60 = days === null || days > 60;
  const staleFor30 = days === null || days > 30;

  if (staleFor60 && engagementScore < 30) return 'high';
  if (staleFor30 || engagementScore < 50) return 'medium';
  return 'low';
}

const WINDOW_DAYS = 30;

async function loadEngagementInputs(db: typeof Db, memberId: string): Promise<{ userId: string | null; inputs: EngagementInputs } | null> {
  const [memberRow] = await db.select({ userId: members.userId }).from(members).where(eq(members.id, memberId)).limit(1);
  if (!memberRow) return null;

  const windowStart = new Date(Date.now() - WINDOW_DAYS * 24 * 60 * 60 * 1000);

  const [[viewsRow], [clicksRow]] = await Promise.all([
    db.select({ total: count() }).from(memberViewLog).where(and(eq(memberViewLog.memberId, memberId), gte(memberViewLog.viewedAt, windowStart))),
    db.select({ total: count() }).from(jobApplicationClicks).where(and(eq(jobApplicationClicks.memberId, memberId), gte(jobApplicationClicks.clickedAt, windowStart))),
  ]);

  let conversationsCount = 0;
  let classifiedsViewsTotal = 0;
  let lastLogin: Date | null = null;

  if (memberRow.userId) {
    const [[convRow], [classifiedsRow], [userRow]] = await Promise.all([
      db
        .select({ total: count() })
        .from(conversations)
        .where(and(or(eq(conversations.buyerId, memberRow.userId), eq(conversations.sellerId, memberRow.userId)), gte(conversations.createdAt, windowStart))),
      // Lifetime, not windowed — classifieds.viewCount is a single
      // running counter with no per-view timestamp (same documented
      // limitation as members.views before this phase's own
      // member_view_log fix), so a 30-day window isn't derivable
      // without a second new log table, which was out of proportion
      // for this same phase. Disclosed, not silently approximated as
      // "30-day" the way the other three fields are. See BLOCKERS.md.
      db.select({ total: sql<number>`coalesce(sum(${classifieds.viewCount}), 0)`.mapWith(Number) }).from(classifieds).where(eq(classifieds.posterId, memberRow.userId)),
      db.select({ lastLoginAt: user.lastLoginAt }).from(user).where(eq(user.id, memberRow.userId)).limit(1),
    ]);
    conversationsCount = convRow?.total ?? 0;
    classifiedsViewsTotal = classifiedsRow?.total ?? 0;
    lastLogin = userRow?.lastLoginAt ?? null;
  }

  return {
    userId: memberRow.userId,
    inputs: {
      profileViews30d: viewsRow?.total ?? 0,
      conversationsStarted: conversationsCount,
      jobsApplied: clicksRow?.total ?? 0,
      classifiedsViews: classifiedsViewsTotal,
      lastLogin,
    },
  };
}

export type EngagementResult = {
  inputs: EngagementInputs;
  engagementScore: number;
  churnRisk: ChurnRisk;
};

// Task 1/4 combined "calculate + persist" — one row per member,
// upserted (see profile-engagement-metrics.ts for why this is a
// snapshot table, not a log). Shared by member.getEngagementMetrics,
// admin.getChurnRiskMembers, and the weekly re-engagement sweep so all
// three read the exact same numbers computed the exact same way.
export async function computeAndPersistEngagementMetrics(db: typeof Db, memberId: string): Promise<EngagementResult | null> {
  const loaded = await loadEngagementInputs(db, memberId);
  if (!loaded) return null;

  const now = new Date();
  const engagementScore = computeEngagementScore(loaded.inputs, now);
  const churnRisk = computeChurnRisk(engagementScore, loaded.inputs.lastLogin, now);

  await db
    .insert(profileEngagementMetrics)
    .values({
      memberId,
      profileViews30d: loaded.inputs.profileViews30d,
      conversationsStarted: loaded.inputs.conversationsStarted,
      jobsApplied: loaded.inputs.jobsApplied,
      classifiedsViews: loaded.inputs.classifiedsViews,
      lastLogin: loaded.inputs.lastLogin,
      engagementScore,
      churnRisk,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: profileEngagementMetrics.memberId,
      set: {
        profileViews30d: loaded.inputs.profileViews30d,
        conversationsStarted: loaded.inputs.conversationsStarted,
        jobsApplied: loaded.inputs.jobsApplied,
        classifiedsViews: loaded.inputs.classifiedsViews,
        lastLogin: loaded.inputs.lastLogin,
        engagementScore,
        churnRisk,
        updatedAt: now,
      },
    });

  return { inputs: loaded.inputs, engagementScore, churnRisk };
}
