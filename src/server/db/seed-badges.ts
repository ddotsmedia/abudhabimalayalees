import 'dotenv/config';
import { db } from './index';
import { badges } from './schema';
import { BADGE_DEFINITIONS } from '@/lib/badges/definitions';

// pnpm db:seed:badges — NOT pnpm db:seed (forbidden by session rules).
// Catalog data (the 15-badge definition list), not fake demo content —
// same category as db:seed:skills. Idempotent via onConflictDoUpdate on
// the real `name` unique constraint, so re-running after editing a
// badge's description/tier/criteria in definitions.ts updates the
// existing row rather than erroring or duplicating.
async function main() {
  for (const def of BADGE_DEFINITIONS) {
    await db
      .insert(badges)
      .values(def)
      .onConflictDoUpdate({
        target: badges.name,
        set: { description: def.description, icon: def.icon, category: def.category, tier: def.tier, criteria: def.criteria },
      });
  }
  console.log(`Seeded ${BADGE_DEFINITIONS.length} badges.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
