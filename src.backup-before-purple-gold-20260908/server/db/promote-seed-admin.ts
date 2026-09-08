import 'dotenv/config';
import { eq } from 'drizzle-orm';
import { db } from './index';
import { user } from './schema';

// One-off: promote the pnpm db:seed:demo account to role='admin'. Idempotent
// (safe to re-run) — targets the fixed seed email, not a raw SQL command
// left lying around. Not wired to any other flow; run manually once after
// seeding.
const SEED_ADMIN_EMAIL = 'admin@abudhabimalayalees.com';

async function main() {
  const [updated] = await db
    .update(user)
    .set({ role: 'admin' })
    .where(eq(user.email, SEED_ADMIN_EMAIL))
    .returning({ email: user.email, role: user.role });

  if (!updated) {
    console.error(`No user found with email ${SEED_ADMIN_EMAIL}. Run pnpm db:seed:demo first.`);
    process.exit(1);
  }

  console.log(`Promoted ${updated.email} to role=${updated.role}.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
