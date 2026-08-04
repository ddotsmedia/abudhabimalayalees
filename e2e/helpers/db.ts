import 'dotenv/config';
import postgres from 'postgres';

// Direct `postgres` (postgres-js) access, the same driver
// src/server/db/index.ts uses — deliberately NOT drizzle's own schema
// import here (that would pull `@/*` path aliases through Playwright's
// own TS loader, which isn't guaranteed to resolve them the same way
// Next's bundler does). Raw tagged-template SQL against a handful of
// well-known tables is simpler and matches this project's own
// established `psql -h 127.0.0.1 -p 5438` verification methodology,
// just issued from Node instead of the psql CLI.
function client() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set — e2e/helpers/db.ts needs the same .env this app runs on.');
  }
  return postgres(connectionString, { max: 1 });
}

// Deletes a synthetic professional/business-owner account this suite
// created, plus everything that cascades from it. `members.userId` and
// `businesses.ownerId` are both real `onDelete: 'set null'` FKs (never
// 'cascade' — confirmed by reading their own schema files before writing
// this), so the `members` row (and any business it still owns) has to be
// deleted explicitly before the `user` row rather than relying on a
// cascade that doesn't exist for either of those two FKs. Every
// `members.id`/`businesses.id` CHILD table, by contrast, genuinely is
// `onDelete: 'cascade'` (confirmed the same way, across every schema
// file with a `members.id`/`businesses.id` FK) — so once those two top-
// level rows are gone, skills/timeline/badges/compliance/document-vault/
// social-links and business locations/hours/licenses/documents/reviews/
// etc. all go with them automatically.
export async function cleanupTestAccountByEmail(email: string): Promise<void> {
  const sql = client();
  try {
    await sql`DELETE FROM members WHERE user_id IN (SELECT id FROM "user" WHERE email = ${email})`;
    await sql`DELETE FROM businesses WHERE owner_id IN (SELECT id FROM "user" WHERE email = ${email})`;
    await sql`DELETE FROM "user" WHERE email = ${email}`;
  } finally {
    await sql.end();
  }
}

export async function cleanupTestBusinessesByName(namePrefix: string): Promise<void> {
  const sql = client();
  try {
    await sql`DELETE FROM businesses WHERE name LIKE ${namePrefix + '%'}`;
  } finally {
    await sql.end();
  }
}

export async function cleanupTestJobsByTitle(titlePrefix: string): Promise<void> {
  const sql = client();
  try {
    await sql`DELETE FROM jobs WHERE title LIKE ${titlePrefix + '%'}`;
  } finally {
    await sql.end();
  }
}

// `classifieds.posterId` is a real `onDelete: 'cascade'` FK (unlike
// `members.userId`/`businesses.ownerId`), so `cleanupTestAccountByEmail`
// already removes every listing a synthetic account created the moment
// its `user` row goes. This is only a safety-net sweep (matching
// `cleanupTestBusinessesByName`/`cleanupTestJobsByTitle`'s own role in
// global-teardown.ts) for the case a spec's own account cleanup never
// runs at all (e.g. a hard crash before the `finally` block).
export async function cleanupTestClassifiedsByTitle(titlePrefix: string): Promise<void> {
  const sql = client();
  try {
    await sql`DELETE FROM classifieds WHERE title LIKE ${titlePrefix + '%'}`;
  } finally {
    await sql.end();
  }
}

export async function insertSyntheticJob(input: {
  posterId: string;
  title: string;
  company: string;
  description: string;
  applyUrl: string;
}): Promise<void> {
  const sql = client();
  try {
    await sql`
      INSERT INTO jobs (poster_id, title, company, description, apply_method, apply_url, status)
      VALUES (${input.posterId}, ${input.title}, ${input.company}, ${input.description}, 'external_url', ${input.applyUrl}, 'published')
    `;
  } finally {
    await sql.end();
  }
}

export async function insertSyntheticBusiness(input: {
  ownerId: string;
  name: string;
  area: string;
  address: string;
}): Promise<void> {
  const sql = client();
  try {
    await sql`
      INSERT INTO businesses (owner_id, name, area, address, status)
      VALUES (${input.ownerId}, ${input.name}, ${input.area}, ${input.address}, 'published')
    `;
  } finally {
    await sql.end();
  }
}

// Verification helper — mirrors this project's own established
// "create synthetic -> verify -> delete -> reconfirm zero remaining"
// methodology. Returns real counts, not a fabricated "all clean" claim.
export async function countRemainingTestRows(): Promise<{ users: number; businesses: number; jobs: number }> {
  const sql = client();
  try {
    const [userRow] = await sql<{ count: number }[]>`SELECT count(*)::int AS count FROM "user" WHERE email LIKE ${'playwright-test-%'}`;
    const [businessRow] = await sql<{ count: number }[]>`SELECT count(*)::int AS count FROM businesses WHERE name LIKE ${'PLAYWRIGHT-TEST-%'}`;
    const [jobRow] = await sql<{ count: number }[]>`SELECT count(*)::int AS count FROM jobs WHERE title LIKE ${'PLAYWRIGHT-TEST-%'}`;
    return { users: userRow.count, businesses: businessRow.count, jobs: jobRow.count };
  } finally {
    await sql.end();
  }
}
