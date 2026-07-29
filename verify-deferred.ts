import 'dotenv/config';
import { createCallerFactory } from '@/server/trpc/trpc';
import { appRouter } from '@/server/trpc/root';
import { db } from '@/server/db';
import { businesses, products, businessReviews, user, businessViewSnapshots, searchHistory } from '@/server/db/schema';
import { eq, inArray } from 'drizzle-orm';
import { recomputeTrendingScores } from '@/lib/trending-score';

const createCaller = createCallerFactory(appRouter);
let passed = 0;
let failed = 0;

function check(name: string, cond: boolean) {
  if (cond) {
    passed++;
    console.log(`  OK  ${name}`);
  } else {
    failed++;
    console.log(`FAIL  ${name}`);
  }
}

async function main() {
  const [testUser] = await db.select({ id: user.id }).from(user).limit(1);
  if (!testUser) throw new Error('no user rows to test against');

  const anonCaller = createCaller({ db, session: null, userId: null, headers: undefined, clientIp: null });
  const authCaller = createCaller({ db, session: { user: { id: testUser.id } } as any, userId: testUser.id, headers: undefined, clientIp: null });

  // --- seed 3 throwaway published businesses ---
  const inserted = await db
    .insert(businesses)
    .values([
      { name: 'Verify Biz A', category: 'restaurant', emirate: 'Abu Dhabi', status: 'published', views: 50, latitude: 24.45, longitude: 54.37 },
      { name: 'Verify Biz B', category: 'restaurant', emirate: 'Abu Dhabi', status: 'published', views: 5, latitude: 24.46, longitude: 54.38 },
      { name: 'Verify Biz C', category: 'restaurant', emirate: 'Abu Dhabi', status: 'published', views: 0, latitude: 24.47, longitude: 54.39 },
    ] as any)
    .returning({ id: businesses.id });
  const [bizA, bizB, bizC] = inserted.map((r) => r.id);

  try {
    // --- 1. trending-score recompute ---
    const result1 = await recomputeTrendingScores(db);
    check('recomputeTrendingScores processes at least the 3 seeded rows', result1.businessesProcessed >= 3);

    const snaps1 = await db.select().from(businessViewSnapshots).where(eq(businessViewSnapshots.businessId, bizA));
    check('first run inserts a snapshot per business (no prior baseline)', snaps1.length === 1);

    const [rowAfterRun1] = await db.select({ trendingScore: businesses.trendingScore }).from(businesses).where(eq(businesses.id, bizA));
    check('first run trendingScore is 0 (no baseline yet)', rowAfterRun1.trendingScore === 0);

    // Simulate an hour passing with more views on A, none on B/C, then re-run.
    await db.update(businesses).set({ views: 80 }).where(eq(businesses.id, bizA));
    await db
      .update(businessViewSnapshots)
      .set({ capturedAt: new Date(Date.now() - 60 * 60 * 1000) })
      .where(eq(businessViewSnapshots.businessId, bizA));
    await db
      .update(businessViewSnapshots)
      .set({ capturedAt: new Date(Date.now() - 60 * 60 * 1000) })
      .where(eq(businessViewSnapshots.businessId, bizB));

    const result2 = await recomputeTrendingScores(db);
    check('second run processes again', result2.businessesProcessed >= 3);

    const [rowAfterRun2] = await db.select({ trendingScore: businesses.trendingScore }).from(businesses).where(eq(businesses.id, bizA));
    check('second run: trendingScore = 30 (80 - 50 baseline)', rowAfterRun2.trendingScore === 30);

    const [rowBfterRun2] = await db.select({ trendingScore: businesses.trendingScore }).from(businesses).where(eq(businesses.id, bizB));
    check('second run: unchanged-views business has trendingScore = 0', rowBfterRun2.trendingScore === 0);

    // --- 2. advancedSearch trending sort uses trendingScore ---
    const trendingResults = await anonCaller.search.advancedSearch({ page: 1, sortBy: 'trending', searchQuery: 'Verify Biz' });
    const orderIds = trendingResults.items.map((i) => i.id);
    check('trending sort ranks the 30-delta business first among the 3 seeded', orderIds.indexOf(bizA) < orderIds.indexOf(bizB) && orderIds.indexOf(bizA) < orderIds.indexOf(bizC));
    const bizAItem = trendingResults.items.find((i) => i.id === bizA);
    check('isTrending true for trendingScore >= 5', bizAItem?.isTrending === true);
    const bizBItem = trendingResults.items.find((i) => i.id === bizB);
    check('isTrending false for trendingScore 0', bizBItem?.isTrending === false);

    // --- 3. comparison + PDF export ---
    const compareRows = await anonCaller.comparison.compareBusinesses({ businessIds: [bizA, bizB, bizC] });
    check('compareBusinesses returns 3 rows in requested order', compareRows.length === 3 && compareRows[0].id === bizA);

    const pdf = await anonCaller.comparison.exportComparisonPdf({ businessIds: [bizA, bizB, bizC] });
    check('exportComparisonPdf returns base64 PDF content', pdf.encoding === 'base64' && pdf.mimeType === 'application/pdf');
    const pdfBuffer = Buffer.from(pdf.content, 'base64');
    check('decoded PDF starts with %PDF magic bytes', pdfBuffer.subarray(0, 4).toString('ascii') === '%PDF');
    check('PDF is non-trivial size', pdfBuffer.length > 500);

    // --- 4. search history ---
    await db.delete(searchHistory).where(eq(searchHistory.userId, testUser.id));
    const logResult1 = await authCaller.search.logSearch({ searchQuery: 'Verify Biz', filters: { searchQuery: 'Verify Biz' } });
    check('logSearch inserts a fresh row', logResult1.logged === true);
    const logResult2 = await authCaller.search.logSearch({ searchQuery: 'Verify Biz', filters: { searchQuery: 'Verify Biz' } });
    check('logSearch skips an exact-duplicate consecutive entry', logResult2.logged === false);
    const logResult3 = await authCaller.search.logSearch({ searchQuery: 'Different Query', filters: { searchQuery: 'Different Query' } });
    check('logSearch inserts a genuinely different search', logResult3.logged === true);

    const history = await authCaller.search.getSearchHistory();
    check('getSearchHistory returns 2 rows (dup skipped)', history.length === 2);
    check('getSearchHistory newest first', history[0].searchQuery === 'Different Query');

    await authCaller.search.clearSearchHistory();
    const historyAfterClear = await authCaller.search.getSearchHistory();
    check('clearSearchHistory empties the list', historyAfterClear.length === 0);

    // Anonymous caller cannot log/read history (protectedProcedure).
    let anonRejected = false;
    try {
      await anonCaller.search.logSearch({ filters: {} });
    } catch {
      anonRejected = true;
    }
    check('logSearch rejects an unauthenticated caller', anonRejected);

    // --- 5. getMapListings honors radiusKm/lat/lng (server-side plumbing the radius-draw UI now drives) ---
    const nearAOnly = await anonCaller.search.getMapListings({ searchQuery: 'Verify Biz', lat: 24.45, lng: 54.37, radiusKm: 5 });
    check('getMapListings with a tight radius returns at least the center business', nearAOnly.some((r) => r.id === bizA));
  } finally {
    await db.delete(searchHistory).where(eq(searchHistory.userId, testUser.id));
    await db.delete(businessViewSnapshots).where(inArray(businessViewSnapshots.businessId, [bizA, bizB, bizC]));
    await db.delete(products).where(inArray(products.businessId, [bizA, bizB, bizC]));
    await db.delete(businessReviews).where(inArray(businessReviews.businessId, [bizA, bizB, bizC]));
    await db.delete(businesses).where(inArray(businesses.id, [bizA, bizB, bizC]));
  }

  console.log(`\n${passed}/${passed + failed} checks passed`);
  if (failed > 0) process.exit(1);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
