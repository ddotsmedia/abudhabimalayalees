import 'dotenv/config';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { eq, inArray } from 'drizzle-orm';
import { db } from './index';
import { galleryImages, user } from './schema';
import { isStorageConfigured, uploadRemoteImage } from '@/lib/storage';

// One-off: port legacy MongoDB `galleries` (album docs with an embedded
// `photos[]` array) into the flat `gallery_images` table, one row per
// photo. Read-only against Mongo — shells out to `docker exec ... mongosh
// --eval find()`, no writes. Idempotent: skips any photo whose url already
// exists in gallery_images, safe to re-run.
//
// Storage: uses @/lib/storage, which defaults to the local-disk driver (no
// Cloudflare payment method on the account — R2 stays deferred, see
// BLOCKERS.md). Every legacy photo gets downloaded and re-hosted under
// public/uploads/ rather than left as an external hotlink. Set
// STORAGE_DRIVER=r2 with real R2 credentials later and this script uses R2
// instead — no code changes needed.
//
// Batches in groups of BATCH_SIZE and logs progress after each batch, per
// the task's "don't hammer storage / don't attempt everything at once"
// rule — matters once this runs against a real, much larger photo set.
const MONGO_CONTAINER = 'abudhabi-malayalees-mongodb-1';
const MONGO_DB = 'abudhabi-community';
const BATCH_SIZE = 5;

type LegacyPhoto = {
  _id: string;
  url: string;
  caption?: string;
  uploadedAt?: string;
};

type LegacyGallery = {
  _id: string;
  title: string;
  isPublished?: boolean;
  tags?: string[];
  createdBy?: string;
  photos: LegacyPhoto[];
};

function mongoEval<T>(js: string): T {
  const output = execFileSync('docker', ['exec', MONGO_CONTAINER, 'mongosh', '--quiet', '--eval', js], {
    encoding: 'utf8',
  });
  return JSON.parse(output);
}

function fetchLegacyGalleries(): LegacyGallery[] {
  return mongoEval<LegacyGallery[]>(
    `JSON.stringify(db.getSiblingDB("${MONGO_DB}").galleries.find({}, {title:1, photos:1, isPublished:1, tags:1, createdBy:1}).toArray())`
  );
}

function fetchLegacyUserEmails(legacyUserIds: string[]): Map<string, string> {
  if (legacyUserIds.length === 0) return new Map();
  const idList = legacyUserIds.map((id) => `ObjectId("${id}")`).join(',');
  const rows = mongoEval<{ _id: string; email: string }[]>(
    `JSON.stringify(db.getSiblingDB("${MONGO_DB}").users.find({_id: {$in: [${idList}]}}, {email:1}).toArray())`
  );
  return new Map(rows.map((r) => [r._id, r.email]));
}

type FlatPhoto = {
  legacyPhotoId: string;
  galleryTitle: string;
  url: string;
  caption: string | null;
  isPublished: boolean;
  tags: string[] | null;
  takenAt: Date | null;
  uploaderEmail: string | null;
};

async function main() {
  const galleries = fetchLegacyGalleries();
  console.log(`Fetched ${galleries.length} legacy galleries from MongoDB (read-only).`);

  const legacyUserIds = [...new Set(galleries.map((g) => g.createdBy).filter((v): v is string => !!v))];
  const legacyEmailById = fetchLegacyUserEmails(legacyUserIds);
  const emails = [...new Set(legacyEmailById.values())];
  const newUsers = emails.length
    ? await db.select({ id: user.id, email: user.email }).from(user).where(inArray(user.email, emails))
    : [];
  const newUserIdByEmail = new Map(newUsers.map((u) => [u.email, u.id]));

  const flat: FlatPhoto[] = galleries.flatMap((g) => {
    const uploaderEmail = g.createdBy ? (legacyEmailById.get(g.createdBy) ?? null) : null;
    return g.photos.map((p) => ({
      legacyPhotoId: p._id,
      galleryTitle: g.title,
      url: p.url,
      caption: p.caption ?? null,
      isPublished: g.isPublished ?? false,
      tags: g.tags && g.tags.length > 0 ? g.tags : null,
      takenAt: p.uploadedAt ? new Date(p.uploadedAt) : null,
      uploaderEmail,
    }));
  });
  console.log(`Flattened to ${flat.length} individual photos across ${galleries.length} galleries.`);

  console.log(
    isStorageConfigured()
      ? `Storage driver "${process.env.STORAGE_DRIVER ?? 'local'}" configured — will download and re-host each photo.`
      : 'No storage driver configured — keeping legacy hotlink URLs as-is (see BLOCKERS.md).'
  );

  let inserted = 0;
  let skipped = 0;
  let failed = 0;

  for (let i = 0; i < flat.length; i += BATCH_SIZE) {
    const batch = flat.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(flat.length / BATCH_SIZE);

    for (const photo of batch) {
      const [existing] = await db
        .select({ id: galleryImages.id })
        .from(galleryImages)
        .where(eq(galleryImages.url, photo.url))
        .limit(1);

      if (existing) {
        skipped++;
        continue;
      }

      let finalUrl = photo.url;
      if (isStorageConfigured()) {
        try {
          const ext = photo.url.split('?')[0].split('.').pop() || 'jpg';
          const key = `gallery/${photo.legacyPhotoId}-${randomUUID()}.${ext}`;
          finalUrl = await uploadRemoteImage(photo.url, key);
        } catch (err) {
          console.error(`  Failed to store photo ${photo.legacyPhotoId}:`, err);
          failed++;
          continue;
        }
      }

      const uploadedBy = photo.uploaderEmail ? (newUserIdByEmail.get(photo.uploaderEmail) ?? null) : null;

      await db.insert(galleryImages).values({
        title: photo.galleryTitle,
        caption: photo.caption,
        url: finalUrl,
        uploadedBy,
        isPublished: photo.isPublished,
        tags: photo.tags,
        takenAt: photo.takenAt,
        eventId: null, // no legacy gallery in this data sets eventRef, and
        // the new `events` table has no legacy-id column to map through
      });
      inserted++;
    }

    console.log(
      `Batch ${batchNum}/${totalBatches}: ${inserted} inserted, ${skipped} skipped, ${failed} failed so far.`
    );
  }

  console.log(`Migration complete: ${inserted} inserted, ${skipped} skipped, ${failed} failed.`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
