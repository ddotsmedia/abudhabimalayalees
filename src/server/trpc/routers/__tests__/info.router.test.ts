import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { TRPCError } from '@trpc/server';
import { eq, like } from 'drizzle-orm';
import { createCaller } from '@/server/trpc/root';
import { createTRPCContext } from '@/server/trpc/trpc';
import { db } from '@/server/db';
import { user } from '@/server/db/schema/auth';
import { adminAuditLogs } from '@/server/db/schema/admin-audit-logs';
import { infoArticles } from '@/server/db/schema/info';
import { isInfoCategory } from '@/lib/info-categories';

// Real createCaller against the local test database (same pattern as
// jobs.router.test.ts). Every row this file creates is tagged with RUN so
// cleanup removes only these rows.
const RUN = `itest${Date.now()}`;
const ADMIN_ID = `${RUN}-admin`;
const created: string[] = [];

async function anonCaller() {
  return createCaller(await createTRPCContext());
}

async function adminCaller() {
  const base = await createTRPCContext();
  return createCaller({
    ...base,
    userId: ADMIN_ID,
    session: { user: { id: ADMIN_ID, role: 'admin' } } as unknown as typeof base.session,
  });
}

async function memberCaller() {
  const base = await createTRPCContext();
  return createCaller({
    ...base,
    userId: `${RUN}-member`,
    session: { user: { id: `${RUN}-member`, role: 'member' } } as unknown as typeof base.session,
  });
}

let seq = 0;
async function insertArticle(overrides: Partial<typeof infoArticles.$inferInsert> = {}) {
  seq += 1;
  const slug = `${RUN}-${seq}`;
  const [row] = await db
    .insert(infoArticles)
    .values({
      category: 'newcomers',
      title: `${RUN} guide ${seq}`,
      slug,
      content: 'This is a long enough test body for the info hub.',
      status: 'draft',
      ...overrides,
    })
    .returning();
  created.push(row.id);
  return row;
}

beforeAll(async () => {
  await db
    .insert(user)
    .values({ id: ADMIN_ID, name: 'Info Test Admin', email: `${RUN}-admin@example.test`, role: 'admin' })
    .onConflictDoNothing();
});

afterAll(async () => {
  if (created.length) {
    await db.delete(infoArticles).where(like(infoArticles.slug, `${RUN}%`));
  }
  await db.delete(adminAuditLogs).where(eq(adminAuditLogs.adminId, ADMIN_ID));
  await db.delete(user).where(eq(user.id, ADMIN_ID));
});

describe('info.list / info.getBySlug (public)', () => {
  it('returns only published guides and hides drafts, pending, rejected and archived', async () => {
    await insertArticle({ status: 'draft' });
    await insertArticle({ status: 'pending_review' });
    await insertArticle({ status: 'rejected' });
    await insertArticle({ status: 'archived' });
    const live = await insertArticle({ status: 'published', publishedAt: new Date() });

    const anon = await anonCaller();
    const result = await anon.info.list({ q: RUN, limit: 24 });
    expect(result.items.map((item) => item.slug)).toEqual([live.slug]);
  });

  it('returns NOT_FOUND from getBySlug for a non-published guide', async () => {
    const draft = await insertArticle({ status: 'draft' });
    const anon = await anonCaller();
    await expect(anon.info.getBySlug({ slug: draft.slug })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('never returns admin-only fields to the public', async () => {
    const live = await insertArticle({
      status: 'published',
      publishedAt: new Date(),
      kind: 'community_tip',
      reviewNote: 'internal note',
    });
    const anon = await anonCaller();
    const article = await anon.info.getBySlug({ slug: live.slug });
    expect(article).not.toHaveProperty('reviewNote');
    expect(article).not.toHaveProperty('authorId');
    expect(article).not.toHaveProperty('reviewedBy');
    expect(article.stale).toBe(false);
  });

  it('flags guides verified more than 12 months ago as stale', async () => {
    const old = await insertArticle({
      status: 'published',
      publishedAt: new Date(),
      lastVerifiedAt: new Date(Date.now() - 400 * 24 * 60 * 60 * 1000),
    });
    const anon = await anonCaller();
    const article = await anon.info.getBySlug({ slug: old.slug });
    expect(article.stale).toBe(true);
  });

  it('treats % and _ in search as literal characters', async () => {
    await insertArticle({ status: 'published', publishedAt: new Date(), title: `${RUN} 50% fees` });
    await insertArticle({ status: 'published', publishedAt: new Date(), title: `${RUN} 5000 off` });
    await insertArticle({ status: 'published', publishedAt: new Date(), title: `${RUN} a_b rules` });
    await insertArticle({ status: 'published', publishedAt: new Date(), title: `${RUN} axb rules` });

    const anon = await anonCaller();
    const percent = await anon.info.list({ q: `${RUN} 50%`, limit: 24 });
    expect(percent.items.map((i) => i.title)).toEqual([`${RUN} 50% fees`]);

    const underscore = await anon.info.list({ q: `${RUN} a_b`, limit: 24 });
    expect(underscore.items.map((i) => i.title)).toEqual([`${RUN} a_b rules`]);
  });
});

describe('info admin procedures', () => {
  it('rejects anonymous and non-admin callers', async () => {
    const anon = await anonCaller();
    await expect(anon.info.adminList({ page: 1 })).rejects.toBeInstanceOf(TRPCError);

    const member = await memberCaller();
    await expect(member.info.adminList({ page: 1 })).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('blocks publishing a verified guide without source name, https link or date', async () => {
    const admin = await adminCaller();
    const base = { status: 'draft' as const, kind: 'verified' as const };

    const noSource = await insertArticle({ ...base, sourceUrl: 'https://example.test/a', lastVerifiedAt: new Date() });
    await expect(admin.info.adminPublish({ id: noSource.id })).rejects.toMatchObject({
      code: 'BAD_REQUEST',
      message: 'Verified guides need a source name before publishing.',
    });

    const httpOnly = await insertArticle({
      ...base,
      sourceName: 'Official',
      sourceUrl: 'http://example.test/a',
      lastVerifiedAt: new Date(),
    });
    await expect(admin.info.adminPublish({ id: httpOnly.id })).rejects.toMatchObject({ code: 'BAD_REQUEST' });

    const noDate = await insertArticle({ ...base, sourceName: 'Official', sourceUrl: 'https://example.test/a' });
    await expect(admin.info.adminPublish({ id: noDate.id })).rejects.toMatchObject({ code: 'BAD_REQUEST' });
  });

  it('publishes a verified guide once source name, https link and date are set', async () => {
    const ready = await insertArticle({
      kind: 'verified',
      status: 'draft',
      sourceName: 'Official',
      sourceUrl: 'https://example.test/a',
      lastVerifiedAt: new Date(),
    });
    const admin = await adminCaller();
    const published = await admin.info.adminPublish({ id: ready.id });
    expect(published.status).toBe('published');
    expect(published.publishedAt).toBeInstanceOf(Date);
    expect(published.reviewedBy).toBe(ADMIN_ID);
  });

  it('sanitizes script tags out of saved content', async () => {
    const admin = await adminCaller();
    const saved = await admin.info.adminSave({
      kind: 'verified',
      category: 'housing',
      title: `${RUN} sanitize check`,
      content: 'Safe text before. <script>alert("x")</script> Safe text after.',
      language: 'en',
    });
    created.push(saved.id);
    expect(saved.content).not.toContain('<script');
    expect(saved.content).toContain('Safe text before.');
    expect(saved.status).toBe('draft');
  });

  it('rejects an unknown category on save', async () => {
    const admin = await adminCaller();
    await expect(
      admin.info.adminSave({
        kind: 'verified',
        category: 'not-a-category',
        title: `${RUN} bad category`,
        content: 'Long enough content for the schema check.',
        language: 'en',
      })
    ).rejects.toThrow();
  });
});

describe('isInfoCategory', () => {
  it('accepts known slugs and rejects everything else', () => {
    expect(isInfoCategory('newcomers')).toBe(true);
    expect(isInfoCategory('consular')).toBe(true);
    expect(isInfoCategory('unknown')).toBe(false);
    expect(isInfoCategory('')).toBe(false);
  });
});
