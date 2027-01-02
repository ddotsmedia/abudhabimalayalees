import { it, expect } from 'vitest';
import { auditAllPages } from '@/lib/heading-audit';

it('every public page has exactly one main heading and no skipped levels', () => {
  const pages = auditAllPages();
  expect(pages.length).toBeGreaterThan(25);
  expect(pages.filter((p) => p.hasAnyIssue).map((p) => ({ route: p.route, h1: p.h1Count, orphan: p.orphanLevels, fake: p.fakeHeadings.map((f) => f.file) }))).toEqual([]);
  expect(pages.some((p) => p.route.startsWith('/admin'))).toBe(false);
});
