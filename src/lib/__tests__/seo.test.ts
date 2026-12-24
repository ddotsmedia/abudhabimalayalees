import { describe, it, expect, vi } from 'vitest';

vi.mock('@/server/db', () => ({ db: {} }));
vi.mock('@/lib/trpc/server', () => ({ getServerCaller: vi.fn() }));

import { keepUsedBranches } from '@/lib/sitemap';
import { verificationCode } from '@/lib/site-verification';
import { pageMetadata } from '@/lib/page-metadata';

describe('verificationCode', () => {
  it('takes the whole tag or only the code', () => {
    expect(verificationCode('<meta name="google-site-verification" content="AbC_123-xyz4567" />')).toBe('AbC_123-xyz4567');
    expect(verificationCode(' 0123456789ABCDEF ')).toBe('0123456789ABCDEF');
  });
  it.each([[null], [''], ['<script>alert(1)</script>'], ['two words here'], ['short']])('refuses %j', (v) => expect(verificationCode(v)).toBeNull());
});

it('keeps a category only when it or something below it has a product', () => {
  const tree = [{ id: 'a', parentId: null }, { id: 'b', parentId: 'a' }, { id: 'c', parentId: 'b' }, { id: 'd', parentId: 'a' }, { id: 'e', parentId: null }];
  expect(keepUsedBranches(tree, ['c', null]).map((c) => c.id)).toEqual(['a', 'b', 'c']);
  expect(keepUsedBranches(tree, [])).toEqual([]);
});

it('gives each page its own share title, not the homepage one', () => {
  const m = pageMetadata({ title: 'Contact', description: 'x', path: '/contact' });
  expect(m.openGraph).toMatchObject({ title: 'Contact | Abu Dhabi Malayalees', url: '/contact' });
  expect(m.robots).toBeUndefined();
});
