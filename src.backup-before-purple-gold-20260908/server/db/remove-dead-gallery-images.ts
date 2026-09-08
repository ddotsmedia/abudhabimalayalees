import 'dotenv/config';
import { eq } from 'drizzle-orm';
import { db } from './index';
import { galleryImages } from './schema';

// One-off: delete gallery_images rows whose url is currently dead. Checks
// every row live via HEAD (falls back to GET on a non-2xx/HEAD-unsupported
// response) rather than trusting a hardcoded id list from a past
// investigation — the set of dead URLs is exactly whatever fails right now.
// Idempotent: re-running finds whatever is dead at that moment, if anything.
async function isDead(url: string): Promise<boolean> {
  try {
    let res = await fetch(url, { method: 'HEAD' });
    if (res.status === 405 || res.status === 501) {
      res = await fetch(url, { method: 'GET' });
    }
    return !res.ok;
  } catch {
    return true;
  }
}

async function main() {
  const rows = await db
    .select({ id: galleryImages.id, title: galleryImages.title, caption: galleryImages.caption, url: galleryImages.url })
    .from(galleryImages);

  console.log(`Checking ${rows.length} gallery_images rows...`);

  let removed = 0;
  for (const row of rows) {
    const dead = await isDead(row.url);
    if (!dead) continue;

    await db.delete(galleryImages).where(eq(galleryImages.id, row.id));
    console.log(`Removed dead row ${row.id} — "${row.title}" / "${row.caption ?? ''}" — ${row.url}`);
    removed++;
  }

  console.log(`Done: ${removed} dead row(s) removed, ${rows.length - removed} remaining.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
