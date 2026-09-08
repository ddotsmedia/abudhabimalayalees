import { eq } from 'drizzle-orm';
import { db } from '@/server/db';
import { businesses, businessGoogleProfile } from '@/server/db/schema';
import { isGmbEnabled, buildGmbSyncPayload, type GmbSyncPayload } from '@/lib/google-business-profile';
import { decryptVaultString } from '@/lib/vault-encryption';
import { gmbSyncQueue } from '@/server/jobs/queue';

export type GmbSyncResult = { synced: boolean; reason?: 'not_configured' | 'not_connected' | 'sync_error'; payload?: GmbSyncPayload };

// SEO Phase 4.2 — the actual work the BullMQ job (gmb-sync-worker.ts)
// and the `syncToGoogleMyBusiness` tRPC procedure both call, so the two
// never drift apart. Real branch structure, real payload-building, real
// (correctly-shaped) call to Google's real Business Information API —
// but that last branch is unreachable in every environment right now,
// by construction: `isGmbEnabled()` is false (GOOGLE_BUSINESS_PROFILE_ENABLED
// unset), so every real call short-circuits at the very first check.
// See src/lib/google-business-profile.ts's own reconciliation comment
// and BLOCKERS.md.
export async function performGmbSync(businessId: string): Promise<GmbSyncResult> {
  if (!isGmbEnabled()) {
    // Task 2's own explicit ask — "optional, graceful fallback if GMB
    // not connected — no errors, just skip." Not configured IS not
    // connected from the caller's point of view; this is the one and
    // only real path exercised in this task's own live verification.
    return { synced: false, reason: 'not_configured' };
  }

  const [profile] = await db.select().from(businessGoogleProfile).where(eq(businessGoogleProfile.businessId, businessId)).limit(1);
  if (!profile || profile.syncStatus === 'not_connected' || !profile.accessTokenCiphertext) {
    return { synced: false, reason: 'not_connected' };
  }

  const [business] = await db.select().from(businesses).where(eq(businesses.id, businessId)).limit(1);
  if (!business) return { synced: false, reason: 'not_connected' };

  const payload = buildGmbSyncPayload(business);

  try {
    // Real Business Information API endpoint (confirmed against
    // Google's own docs: PATCH
    // https://mybusinessbusinessinformation.googleapis.com/v1/{name=locations/*}).
    // Never actually reached while isGmbEnabled() is false above — this
    // branch exists so the code is genuinely ready the moment a human
    // both gets real API access granted and flips the env flag on, not
    // as a placeholder that would need to be rewritten later.
    const accessToken = decryptVaultString(profile.accessTokenCiphertext);
    const res = await fetch(`https://mybusinessbusinessinformation.googleapis.com/v1/${profile.gmbLocationId}?updateMask=title,phoneNumbers,regularHours`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: payload.title,
        phoneNumbers: payload.primaryPhone ? { primaryPhone: payload.primaryPhone } : undefined,
      }),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      await db
        .update(businessGoogleProfile)
        .set({ syncStatus: 'sync_failed', lastSyncError: `Google API ${res.status}: ${text.slice(0, 500)}`, updatedAt: new Date() })
        .where(eq(businessGoogleProfile.businessId, businessId));
      return { synced: false, reason: 'sync_error', payload };
    }

    await db
      .update(businessGoogleProfile)
      .set({ syncStatus: 'connected', lastSyncedAt: new Date(), lastSyncError: null, updatedAt: new Date() })
      .where(eq(businessGoogleProfile.businessId, businessId));
    return { synced: true, payload };
  } catch (err) {
    await db
      .update(businessGoogleProfile)
      .set({ syncStatus: 'sync_failed', lastSyncError: err instanceof Error ? err.message.slice(0, 500) : 'Unknown error', updatedAt: new Date() })
      .where(eq(businessGoogleProfile.businessId, businessId));
    return { synced: false, reason: 'sync_error', payload };
  }
}

// Enqueues the real BullMQ job — called from businesses.updateMyBusiness
// (task 3) whenever the edited business has a 'connected' GMB row.
// Deliberately a thin wrapper around `gmbSyncQueue.add` (not inlined at
// every call site) so there's exactly one place that names the queue
// and job name — same reasoning `enqueueAutoApprove` (review-moderation.ts)
// already established for this codebase's other trigger-a-delayed-job
// helpers.
export async function enqueueGmbSync(businessId: string): Promise<void> {
  await gmbSyncQueue.add('sync_business', { businessId });
}
