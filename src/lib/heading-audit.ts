import { walkPageImportGraph, findPageFiles, routeFromPageFile, relFromCwd, APP_ROOT } from '@/lib/source-scan';

// SEO Phase 5.1 task 4 — a static source-scan, not a live HTTP-fetch +
// HTML-parse audit. This app is deployed as a plain `pnpm build` + `next
// start` PM2 process on the VPS (no Docker/standalone output for the app
// itself — see ecosystem.config.js), so the full `src/` tree is present on
// disk at runtime, same environment this audit runs in. That makes reading
// the real page/component source at request time genuinely viable, unlike
// a stripped container image. Real per-record content (e.g. which
// businesses have companyMission set) doesn't need auditing separately:
// every business/member/classified/job detail page shares one template
// per content type, so a template-level source check already covers every
// row rendered through it — a live per-row HTML fetch would just be doing
// the same check N times over. The actual page/import-graph walk lives in
// `src/lib/source-scan.ts` (SEO Phase 5.2 extracted it there so
// image-alt-audit.ts could reuse the identical, already-debugged walk).
//
// Two real, disclosed limitations vs. a true DOM/browser audit:
// 1. Heading *order* is reconstructed via import-declaration order, not
//    actual JSX render position — imports are hoisted to the top of a
//    file regardless of where a component is rendered. So this cannot
//    detect "h3 appears before its h2 sibling" as an order violation.
// 2. What it CAN reliably detect regardless of order: whether a page's
//    aggregate heading set has zero or 2+ real `<h1>`s, and whether a
//    heading level is used with no instance of the level directly above
//    it appearing anywhere on the page (a genuine orphan, not an
//    order artifact) — e.g. an `<h3>` on a page with zero `<h2>`s at all.
// This mirrors `getNapAudit`'s own "flag real signal, don't fabricate
// false precision" posture, just applied to source structure instead of
// DB fields.

const HEADING_RE = /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g;

// Same class signature every real "styled to look like a heading but isn't
// one" bug found in SEO Phase 5.1 shared (font-heading + a large text size +
// a semibold/bold weight) on a tag that isn't a real h1-h6. Order-
// independent class matching since Tailwind class order varies file to
// file.
const FAKE_HEADING_RE = /<(p|div|span|summary)\b[^>]*className="([^"]*)"[^>]*>/g;
const HAS_HEADING_FONT = /(?:^|\s)font-heading\b/;
const HAS_LARGE_TEXT = /(?:^|\s)text-(?:lg|xl|2xl|3xl|4xl)\b/;
const HAS_BOLD_WEIGHT = /(?:^|\s)font-(?:semibold|bold)\b/;

function stripHeadingText(raw: string): string {
  return raw
    .replace(/\{[^}]*\}/g, ' ') // drop JSX expressions, e.g. {business.name}
    .replace(/<[^>]+>/g, ' ') // drop nested tags
    .replace(/\s+/g, ' ')
    .trim();
}

export interface HeadingEntry {
  level: number;
  text: string;
  file: string;
}

export interface FakeHeadingEntry {
  tag: string;
  file: string;
}

export interface PageHeadingAudit {
  route: string;
  file: string;
  headings: HeadingEntry[];
  fakeHeadings: FakeHeadingEntry[];
  h1Count: number;
  missingH1: boolean;
  multipleH1: boolean;
  orphanLevels: number[]; // e.g. [3] means h3 used with zero h2 anywhere on the page
  hasAnyIssue: boolean;
}

export function auditAllPages(): PageHeadingAudit[] {
  const pageFiles: string[] = [];
  findPageFiles(APP_ROOT, pageFiles);

  return pageFiles
    .map((pageFile) => {
      const headings: HeadingEntry[] = [];
      const fakeHeadings: FakeHeadingEntry[] = [];

      walkPageImportGraph(pageFile, (content, relFile) => {
        for (const match of content.matchAll(HEADING_RE)) {
          headings.push({ level: Number(match[1]), text: stripHeadingText(match[2]), file: relFile });
        }
        for (const match of content.matchAll(FAKE_HEADING_RE)) {
          const className = match[2];
          if (HAS_HEADING_FONT.test(className) && HAS_LARGE_TEXT.test(className) && HAS_BOLD_WEIGHT.test(className)) {
            fakeHeadings.push({ tag: match[1], file: relFile });
          }
        }
      });

      const h1Count = headings.filter((h) => h.level === 1).length;
      const levelsPresent = new Set(headings.map((h) => h.level));
      const orphanLevels = [...levelsPresent].filter((level) => level > 1 && !levelsPresent.has(level - 1)).sort();

      return {
        route: routeFromPageFile(pageFile),
        file: relFromCwd(pageFile),
        headings,
        fakeHeadings,
        h1Count,
        missingH1: h1Count === 0,
        multipleH1: h1Count > 1,
        orphanLevels,
        hasAnyIssue: h1Count !== 1 || orphanLevels.length > 0 || fakeHeadings.length > 0,
      };
    })
    .sort((a, b) => Number(b.hasAnyIssue) - Number(a.hasAnyIssue) || a.route.localeCompare(b.route));
}
