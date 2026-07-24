import { isNotNull } from 'drizzle-orm';
import { db } from '@/server/db';
import { members, profileAiSuggestions } from '@/server/db/schema';
import { isAiConfigured, generateProfileSuggestions, buildProfileSnapshot } from '@/lib/ai/profile-optimizer';

// Profile Enhancement Phase 1.1 task 5 — the weekly sweep. Short-circuits
// to a no-op when ANTHROPIC_API_KEY isn't set, same posture as
// gmb-sync.ts (SEO Phase 4.2) when its own required integration isn't
// configured — this job is inert on every environment right now, not
// broken.
//
// Only members with a real `userId` (a self-registered, loggable-in
// account) are processed — Registration Phase 7.3's CSV-imported rows
// have `userId: null` and no one who could ever see or apply a
// suggestion for them; recomputing those would just burn API spend on
// profiles nobody can act on. Same "real scale here is a handful of
// active rows" assumption Optimization Phase 1 documented, so a plain
// sequential loop (one Claude Haiku call at a time, not batched) is
// fine — it also keeps this well under Anthropic's own rate limits
// without needing a queue-internal throttle.
export async function recomputeAllProfileSuggestions(): Promise<{ membersProcessed: number; updated: number; skipped: number }> {
  if (!isAiConfigured()) return { membersProcessed: 0, updated: 0, skipped: 0 };

  const rows = await db.select({ id: members.id }).from(members).where(isNotNull(members.userId));

  let updated = 0;
  let skipped = 0;
  for (const row of rows) {
    try {
      const snapshot = await buildProfileSnapshot(db, row.id);
      if (!snapshot) {
        skipped++;
        continue;
      }
      const suggestions = await generateProfileSuggestions(snapshot);
      const generatedAt = new Date();
      await db
        .insert(profileAiSuggestions)
        .values({ memberId: row.id, suggestions, model: 'claude-haiku-4-5-20251001', generatedAt, updatedAt: generatedAt })
        .onConflictDoUpdate({
          target: profileAiSuggestions.memberId,
          set: { suggestions, model: 'claude-haiku-4-5-20251001', generatedAt, updatedAt: generatedAt },
        });
      updated++;
    } catch (err) {
      console.error(`[profile-ai-suggestions] failed for member ${row.id}:`, err);
      skipped++;
    }
  }

  return { membersProcessed: rows.length, updated, skipped };
}
