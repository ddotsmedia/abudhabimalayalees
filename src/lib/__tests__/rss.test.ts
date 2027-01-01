import { describe, expect, it } from 'vitest';
import { buildRss } from '@/lib/rss';

describe('buildRss', () => {
  it('escapes text and leaves out empty parts', () => {
    const out = buildRss({ title: 'A & B', link: 'https://x.test', description: 'd', items: [{ title: '<script>', link: 'https://x.test/1', description: null, at: null }] });
    expect(out).toContain('A &#38; B');
    expect(out).toContain('&#60;script&#62;');
    expect(out).not.toContain('<pubDate>');
  });
});
