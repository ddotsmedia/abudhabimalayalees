import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { auth } from '../../lib/auth';

// pnpm db:seed:demo — NOT pnpm db:seed (forbidden by session rules). Creates
// exactly one test account via Better Auth's own signup API so the password
// is hashed the same way real signups are. No role/admin-flag column exists
// on the user table yet (see BLOCKERS.md), so this is just a seeded test
// login, not a privilege-gated admin account.
async function main() {
  const email = 'admin@abudhabimalayalees.com';
  const password = randomBytes(9).toString('base64url');
  const name = 'Demo Admin';

  await auth.api.signUpEmail({ body: { email, password, name } });

  const outPath = path.join(process.cwd(), '.seed-credentials.local.md');
  const lines = [
    '# Seeded demo account (gitignored — do not commit)',
    '',
    `Generated: ${new Date().toISOString()}`,
    '',
    `- Email: ${email}`,
    `- Password: ${password}`,
    '',
    'Created via `pnpm db:seed:demo`. No admin role/permission system exists',
    'yet — this is a plain test login. Rotate or delete before real launch.',
    '',
  ];
  fs.writeFileSync(outPath, lines.join('\n'));

  console.log(`Seeded demo user ${email}. Credentials written to ${outPath}`);
  // The Drizzle/postgres.js connection pool opened via '@/server/db' has no
  // idle timeout, so the process never exits on its own — end it explicitly.
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
