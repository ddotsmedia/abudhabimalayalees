import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from './index';
import { galleryImages } from './schema';
import { uploadRemoteImage } from '@/lib/storage';

// One-off: the 5 gallery_images rows left over from the Phase 6 migration
// still hotlink images.unsplash.com (R2 was unconfigured at the time, so
// the migration kept the source URL as-is). Now that local storage works
// end-to-end (verified in Phase 7 — an admin upload was immediately
// retrievable with no restart), there's no reason to keep depending on an
// external host we don't control: 2 of the original 7 hotlinks already
// went dead once (BLOCKERS.md #48). Downloads each and re-hosts it under
// /uploads/gallery/ via the same storage abstraction the admin upload flow
// uses. Idempotent: skips any row whose url already starts with
// /uploads/, safe to re-run.
async function main() {
  const rows = await db.select().from(galleryImages);
  const toBackfill = rows.filter((r) => !r.url.startsWith('/uploads/'));

  console.log(`${rows.length} gallery_images rows, ${toBackfill.length} still on external hotlinks.`);

  let backfilled = 0;
  let failed = 0;

  for (const row of toBackfill) {
    try {
      const ext = row.url.split('?')[0].split('.').pop() || 'jpg';
      const key = `gallery/${randomUUID()}.${ext}`;
      const newUrl = await uploadRemoteImage(row.url, key);

      await db.update(galleryImages).set({ url: newUrl, updatedAt: new Date() }).where(eq(galleryImages.id, row.id));

      console.log(`Backfilled "${row.title}" — ${row.url} -> ${newUrl}`);
      backfilled++;
    } catch (err) {
      console.error(`Failed to backfill "${row.title}" (${row.url}):`, err);
      failed++;
    }
  }

  console.log(`Done: ${backfilled} backfilled, ${failed} failed, ${rows.length - toBackfill.length} already local.`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
