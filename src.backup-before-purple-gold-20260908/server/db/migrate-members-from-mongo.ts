import 'dotenv/config';
import { execFileSync } from 'node:child_process';
import { eq } from 'drizzle-orm';
import { db } from './index';
import { members } from './schema';
import { UAE_AREA_VALUES } from './schema/enums';

// One-off: port real member data from the legacy MongoDB (still running in
// its own Docker container alongside the old site on port 5060) into the
// new Postgres schema. Read-only — shells out to `docker exec ... mongosh
// --eval find()`, a pure query with no writes, so the old site/DB is never
// touched. Idempotent: upserts by membershipId (unique), safe to re-run.
// Tied to this VPS's local Docker setup by design — it's a one-off, not a
// general-purpose tool.
const MONGO_CONTAINER = 'abudhabi-malayalees-mongodb-1';
const MONGO_DB = 'abudhabi-community';

type LegacyMember = {
  name: string;
  occupation?: string;
  company?: string;
  uaeArea?: string;
  keralaDistrict?: string;
  membershipType?: string;
  membershipStatus?: string;
  joinedYear?: number;
  bio?: string;
  isPubliclyVisible?: boolean;
  showOnDirectory?: boolean;
  isFeatured?: boolean;
  membershipId?: string;
  photo?: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
};

function fetchLegacyMembers(): LegacyMember[] {
  const output = execFileSync(
    'docker',
    [
      'exec',
      MONGO_CONTAINER,
      'mongosh',
      '--quiet',
      '--eval',
      `JSON.stringify(db.getSiblingDB("${MONGO_DB}").members.find().toArray())`,
    ],
    { encoding: 'utf8' }
  );
  return JSON.parse(output);
}

function isValidArea(area: string | undefined): area is (typeof UAE_AREA_VALUES)[number] {
  return !!area && (UAE_AREA_VALUES as readonly string[]).includes(area);
}

async function main() {
  const legacyMembers = fetchLegacyMembers();
  console.log(`Fetched ${legacyMembers.length} members from legacy MongoDB (read-only).`);

  let inserted = 0;
  let skipped = 0;

  for (const m of legacyMembers) {
    if (!m.membershipId) {
      console.warn(`Skipping "${m.name}" — no membershipId to key on.`);
      skipped++;
      continue;
    }

    const [existing] = await db
      .select({ id: members.id })
      .from(members)
      .where(eq(members.membershipId, m.membershipId))
      .limit(1);

    if (existing) {
      skipped++;
      continue;
    }

    if (m.uaeArea && !isValidArea(m.uaeArea)) {
      console.warn(`"${m.name}": unrecognized area "${m.uaeArea}", leaving area unset.`);
    }

    await db.insert(members).values({
      membershipId: m.membershipId,
      name: m.name,
      photo: m.photo ?? null,
      email: m.email ?? null,
      phone: m.phone ?? null,
      whatsapp: m.whatsapp ?? null,
      occupation: m.occupation ?? null,
      company: m.company ?? null,
      uaeArea: isValidArea(m.uaeArea) ? m.uaeArea : null,
      keralaDistrict: m.keralaDistrict ?? null,
      membershipType: (m.membershipType as 'general' | 'life' | 'honorary') ?? 'general',
      membershipStatus: (m.membershipStatus as 'active' | 'inactive' | 'pending') ?? 'active',
      joinedYear: m.joinedYear ?? null,
      bio: m.bio ?? null,
      isPubliclyVisible: m.isPubliclyVisible ?? true,
      showOnDirectory: m.showOnDirectory ?? true,
      isFeatured: m.isFeatured ?? false,
    });
    inserted++;
  }

  console.log(`Migration complete: ${inserted} inserted, ${skipped} skipped (already present or invalid).`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
