// PWA & Rich Text Phase 3 — throwaway verification script. Exercises
// every new/changed procedure end-to-end against real synthetic rows,
// including a deliberate stored-XSS payload test (submitted through the
// REAL mutation, not a direct sanitize-html.ts unit call), then deletes
// every synthetic row it created. Run via `pnpm tsx scripts/verify-pwa-
// rich-text-phase3.ts`, not committed to package.json scripts — same
// "written, run, then the script itself is deleted from the repo but
// this transcript documents what it exercised" convention every prior
// phase's own verification pass has used.
import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from '../src/server/db';
import { createCaller } from '../src/server/trpc/root';
import { user, members, businesses, businessReviews, jobs, pushSubscriptions } from '../src/server/db/schema';
import { sanitizeRichTextHtml, htmlToPlainText } from '../src/lib/sanitize-html';

const XSS_PAYLOAD = '<p>Hello</p><script>alert(1)</script><img src=x onerror="alert(2)"><a href="javascript:alert(3)">click</a>';

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
  console.log(`  OK: ${msg}`);
}

function ctxFor(userId: string) {
  return {
    db,
    session: { user: { id: userId, role: 'user' as const } } as never,
    userId,
    headers: undefined,
    clientIp: null,
  };
}

async function main() {
  console.log('--- PWA & Rich Text Phase 3 verification ---');

  // 1. Pure sanitize-html.ts unit checks.
  console.log('\n[1] sanitize-html.ts unit checks');
  const cleanHtml = sanitizeRichTextHtml(XSS_PAYLOAD);
  assert(!cleanHtml.includes('<script'), 'sanitizeRichTextHtml strips <script>');
  assert(!cleanHtml.includes('onerror'), 'sanitizeRichTextHtml strips onerror attribute');
  assert(!cleanHtml.includes('javascript:'), 'sanitizeRichTextHtml strips javascript: URI');
  assert(cleanHtml.includes('<p>Hello</p>'), 'sanitizeRichTextHtml keeps allowed <p> content');
  const plain = htmlToPlainText(XSS_PAYLOAD);
  assert(!plain.includes('<'), 'htmlToPlainText produces no tags at all');
  assert(plain.includes('Hello'), 'htmlToPlainText keeps the real text content');

  // 2. Synthetic user/member setup.
  console.log('\n[2] creating synthetic rows');
  const reviewerUserId = randomUUID();
  const ownerUserId = randomUUID();
  await db.insert(user).values([
    { id: reviewerUserId, name: 'Verify Reviewer', email: `verify-reviewer-${reviewerUserId}@example.test`, emailVerified: true },
    { id: ownerUserId, name: 'Verify Owner', email: `verify-owner-${ownerUserId}@example.test`, emailVerified: true },
  ]);
  const [ownerMember] = await db.insert(members).values({ userId: ownerUserId, name: 'Verify Owner' }).returning({ id: members.id });
  const [reviewerMember] = await db.insert(members).values({ userId: reviewerUserId, name: 'Verify Reviewer' }).returning({ id: members.id });
  console.log(`  created user/member rows (owner=${ownerUserId}, reviewer=${reviewerUserId})`);

  const ownerCaller = createCaller(ctxFor(ownerUserId));
  const reviewerCaller = createCaller(ctxFor(reviewerUserId));

  // 3. businesses.registerBusiness with a real XSS payload.
  console.log('\n[3] businesses.registerBusiness — XSS payload test');
  const registered = await ownerCaller.businesses.registerBusiness({
    name: 'Verify XSS Business',
    category: 'other',
    area: 'Abu Dhabi',
    address: '123 Test Street',
    descriptionHtml: XSS_PAYLOAD,
  });
  const businessId = registered.id;
  const [businessRow] = await db.select().from(businesses).where(eq(businesses.id, businessId)).limit(1);
  assert(!!businessRow, 'business row exists after registerBusiness');
  assert(!businessRow!.descriptionHtml!.includes('<script'), 'stored businesses.descriptionHtml has no <script>');
  assert(!businessRow!.descriptionHtml!.includes('onerror'), 'stored businesses.descriptionHtml has no onerror attr');
  assert(!businessRow!.description!.includes('<'), 'stored businesses.description (plain mirror) has no tags at all');
  assert(businessRow!.description!.includes('Hello'), 'stored businesses.description keeps the real text');
  console.log(`  stored descriptionHtml: ${businessRow!.descriptionHtml}`);
  console.log(`  stored description (plain): ${businessRow!.description}`);

  // Publish it directly (registerBusiness leaves status pending admin
  // review by default) so submitReview's own ownerId/published lookups
  // work exactly like a real approved business.
  await db.update(businesses).set({ status: 'published' }).where(eq(businesses.id, businessId));

  // 4. businesses.submitReview with a real XSS payload.
  console.log('\n[4] businesses.submitReview — XSS payload test');
  const review = await reviewerCaller.businesses.submitReview({ businessId, rating: 5, reviewTextHtml: XSS_PAYLOAD });
  const [reviewRow] = await db.select().from(businessReviews).where(eq(businessReviews.id, review.id)).limit(1);
  assert(!!reviewRow, 'review row exists after submitReview');
  assert(!reviewRow!.reviewTextHtml!.includes('<script'), 'stored reviewTextHtml has no <script>');
  assert(!reviewRow!.reviewText!.includes('<'), 'stored reviewText (plain mirror) has no tags at all');
  console.log(`  stored reviewTextHtml: ${reviewRow!.reviewTextHtml}`);

  // 5. jobs.create with a real XSS payload.
  console.log('\n[5] jobs.create — XSS payload test');
  const job = await ownerCaller.jobs.create({
    title: 'Verify XSS Job',
    company: 'Verify Co',
    description: 'A real job description that is definitely at least twenty characters long, before HTML is considered.',
    descriptionHtml: `<p>A real job description that is definitely at least twenty characters long.</p>${XSS_PAYLOAD}`,
  });
  const [jobRow] = await db.select().from(jobs).where(eq(jobs.id, job.id)).limit(1);
  assert(!!jobRow, 'job row exists after jobs.create');
  assert(!jobRow!.descriptionHtml!.includes('<script'), 'stored jobs.descriptionHtml has no <script>');
  assert(!jobRow!.description.includes('<'), 'stored jobs.description (plain mirror) has no tags at all');
  console.log(`  stored descriptionHtml: ${jobRow!.descriptionHtml}`);

  // 6. members.updateOwnProfile with a real XSS payload (bio).
  console.log('\n[6] members.updateOwnProfile — XSS payload test');
  await reviewerCaller.members.updateOwnProfile({ name: 'Verify Reviewer', bioHtml: XSS_PAYLOAD, showOnDirectory: true });
  const [memberRow] = await db.select().from(members).where(eq(members.userId, reviewerUserId)).limit(1);
  assert(!!memberRow, 'member row exists after updateOwnProfile');
  assert(!memberRow!.bioHtml!.includes('<script'), 'stored members.bioHtml has no <script>');
  assert(!memberRow!.bio!.includes('<'), 'stored members.bio (plain mirror) has no tags at all');
  console.log(`  stored bioHtml: ${memberRow!.bioHtml}`);

  // 7. jobs.update patch semantics — only touches descriptionHtml when sent.
  console.log('\n[7] jobs.update — patch semantics (descriptionHtml only touched when sent)');
  await ownerCaller.jobs.update({ id: job.id, title: 'Verify XSS Job (renamed)' });
  const [jobAfterRename] = await db.select().from(jobs).where(eq(jobs.id, job.id)).limit(1);
  assert(jobAfterRename!.descriptionHtml === jobRow!.descriptionHtml, 'jobs.update without descriptionHtml leaves the stored HTML untouched');
  assert(jobAfterRename!.title === 'Verify XSS Job (renamed)', 'jobs.update applied the actual patched field');

  // 8. updateMyBusiness patch semantics.
  console.log('\n[8] businesses.updateMyBusiness — patch semantics');
  await ownerCaller.businesses.updateMyBusiness({ id: businessId, phone: '+971501234567' });
  const [businessAfterPatch] = await db.select().from(businesses).where(eq(businesses.id, businessId)).limit(1);
  assert(businessAfterPatch!.descriptionHtml === businessRow!.descriptionHtml, 'updateMyBusiness without descriptionHtml leaves stored HTML untouched');
  assert(businessAfterPatch!.phone === '+971501234567', 'updateMyBusiness applied the actual patched field');

  // 9. rich-text image upload endpoint (real base64 -> real stored URL).
  console.log('\n[9] richText.uploadImage');
  const tinyPngBase64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  const uploaded = await reviewerCaller.richText.uploadImage({ filename: 'tiny.png', contentType: 'image/png', dataBase64: tinyPngBase64 });
  assert(!!uploaded.url, 'richText.uploadImage returned a real URL');
  console.log(`  uploaded: ${uploaded.url}`);

  // 10. richText AI assist procedures — degrade gracefully (no ANTHROPIC_API_KEY on this deployment).
  console.log('\n[10] richText.assist* — graceful no-AI-configured degradation');
  const assistResult = await reviewerCaller.richText.assistGrammar({ text: 'this have a grammar mistake' });
  assert(assistResult.text === null, 'assistGrammar returns null text when AI is not configured');

  // 11. pwa.subscribe / pwa.unsubscribe.
  console.log('\n[11] pwa.subscribe / pwa.unsubscribe');
  const endpoint = `https://fcm.googleapis.com/fcm/send/verify-${randomUUID()}`;
  await reviewerCaller.pwa.subscribe({ endpoint, p256dhKey: 'verify-p256dh-key', authKey: 'verify-auth-key', userAgent: 'verify-script' });
  const [subRow] = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint)).limit(1);
  assert(!!subRow && subRow.active, 'push_subscriptions row created and active after pwa.subscribe');
  await reviewerCaller.pwa.unsubscribe({ endpoint });
  const [subRowAfter] = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint)).limit(1);
  assert(!!subRowAfter && !subRowAfter.active, 'push_subscriptions row soft-deactivated after pwa.unsubscribe');

  // 12. pwa.admin.getInstallStats / getOfflineStats — real query shape sanity check.
  console.log('\n[12] pwa.admin.getInstallStats / getOfflineStats (admin role required)');
  const adminUserId = randomUUID();
  await db.insert(user).values({ id: adminUserId, name: 'Verify Admin', email: `verify-admin-${adminUserId}@example.test`, emailVerified: true, role: 'admin' });
  const adminCaller = createCaller({ ...ctxFor(adminUserId), session: { user: { id: adminUserId, role: 'admin' } } as never });
  const installStats = await adminCaller.pwa.admin.getInstallStats();
  assert(typeof installStats.windowDays === 'number', 'getInstallStats returns a real windowDays number');
  const offlineStats = await adminCaller.pwa.admin.getOfflineStats();
  assert(typeof offlineStats.summary.sessionCount === 'number', 'getOfflineStats returns a real sessionCount number');

  // --- cleanup ---
  console.log('\n--- cleanup ---');
  await db.delete(businessReviews).where(eq(businessReviews.id, review.id));
  await db.delete(jobs).where(eq(jobs.id, job.id));
  await db.delete(businesses).where(eq(businesses.id, businessId));
  await db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint));
  await db.delete(members).where(eq(members.id, ownerMember.id));
  await db.delete(members).where(eq(members.id, reviewerMember.id));
  await db.delete(user).where(eq(user.id, reviewerUserId));
  await db.delete(user).where(eq(user.id, ownerUserId));
  await db.delete(user).where(eq(user.id, adminUserId));

  // Confirm cleanup via re-select, same rigor as every prior phase's own verification.
  const [businessAfterDelete] = await db.select().from(businesses).where(eq(businesses.id, businessId)).limit(1);
  const [userAfterDelete] = await db.select().from(user).where(eq(user.id, reviewerUserId)).limit(1);
  assert(!businessAfterDelete, 'synthetic business row confirmed deleted');
  assert(!userAfterDelete, 'synthetic user row confirmed deleted');

  console.log('\n--- ALL CHECKS PASSED ---');
  process.exit(0);
}

main().catch((err) => {
  console.error('\n--- VERIFICATION FAILED ---');
  console.error(err);
  process.exit(1);
});
