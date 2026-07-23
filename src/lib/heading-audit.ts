import fs from 'node:fs';
import path from 'node:path';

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
// the same check N times over.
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

const SRC_ROOT = path.join(process.cwd(), 'src');
const APP_ROOT = path.join(SRC_ROOT, 'app');
const MAX_IMPORT_DEPTH = 4;

const HEADING_RE = /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g;

// Same class signature every real "styled to look like a heading but isn't
// one" bug found in this phase shared (font-heading + a large text size +
// a semibold/bold weight) on a tag that isn't a real h1-h6. Order-
// independent class matching since Tailwind class order varies file to
// file.
const FAKE_HEADING_RE = /<(p|div|span|summary)\b[^>]*className="([^"]*)"[^>]*>/g;
const HAS_HEADING_FONT = /\bfont-heading\b/;
const HAS_LARGE_TEXT = /\btext-(?:lg|xl|2xl|3xl|4xl)\b/;
const HAS_BOLD_WEIGHT = /\bfont-(?:semibold|bold)\b/;

// Captures: [1] "type " if a type-only import (skipped entirely -- no
// runtime JSX can come from it), [2] the import clause (default name
// and/or `{ named, imports }`), [3] the module specifier.
const IMPORT_RE = /^import\s+(type\s+)?([^'"]*?)\s+from\s+['"]([^'"]+)['"];?$/gm;

function stripComments(content: string): string {
  return content.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function resolveImportPath(fromFile: string, specifier: string): string | null {
  if (!specifier.startsWith('.') && !specifier.startsWith('@/')) return null; // skip node_modules/external packages
  const base = specifier.startsWith('@/') ? path.join(SRC_ROOT, specifier.slice(2)) : path.resolve(path.dirname(fromFile), specifier);
  // .tsx only -- a plain .ts util/lib file can't itself contain JSX headings,
  // and following its own imports too just risks pulling in unrelated
  // component files through shared type/constant re-exports (a real false-
  // positive this phase's own test run hit via `schema.ts`).
  const candidates = [`${base}.tsx`, path.join(base, 'index.tsx')];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

// Only follow an import if at least one of its imported local names is
// actually used as a JSX element (`<Name`) in the importing file. Without
// this, importing a file purely for a constant or type it also exports
// (e.g. `import { CATEGORY_LABELS } from '.../business-card'`) would pull
// that file's own unrelated card-title heading into the importer's audit
// -- a real cross-contamination this phase's own test run caught.
function importedNamesUsedAsJsx(content: string, clause: string): boolean {
  const names: string[] = [];
  const namedMatch = clause.match(/\{([^}]*)\}/);
  if (namedMatch) {
    for (const part of namedMatch[1].split(',')) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const asMatch = trimmed.match(/\bas\s+(\w+)$/);
      names.push(asMatch ? asMatch[1] : trimmed.split(/\s+/)[0]);
    }
  }
  const defaultMatch = clause.replace(/\{[^}]*\}/, '').match(/^\s*(\w+)/);
  if (defaultMatch) names.push(defaultMatch[1]);

  return names.some((name) => new RegExp(`<${name}\\b`).test(content));
}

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

function scanFile(filePath: string, visited: Set<string>, depth: number, headings: HeadingEntry[], fakeHeadings: FakeHeadingEntry[]): void {
  if (visited.has(filePath) || depth > MAX_IMPORT_DEPTH) return;
  visited.add(filePath);

  let rawContent: string;
  try {
    rawContent = fs.readFileSync(filePath, 'utf-8');
  } catch {
    return; // resolved path doesn't actually exist as a file (e.g. a type-only barrel) — skip, not fatal
  }
  const content = stripComments(rawContent); // avoid matching example markup inside doc comments

  const relFile = path.relative(process.cwd(), filePath).replace(/\\/g, '/');

  for (const match of content.matchAll(HEADING_RE)) {
    headings.push({ level: Number(match[1]), text: stripHeadingText(match[2]), file: relFile });
  }

  for (const match of content.matchAll(FAKE_HEADING_RE)) {
    const className = match[2];
    if (HAS_HEADING_FONT.test(className) && HAS_LARGE_TEXT.test(className) && HAS_BOLD_WEIGHT.test(className)) {
      fakeHeadings.push({ tag: match[1], file: relFile });
    }
  }

  for (const match of content.matchAll(IMPORT_RE)) {
    const [, isTypeOnly, clause, specifier] = match;
    if (isTypeOnly) continue;
    if (!importedNamesUsedAsJsx(content, clause)) continue;
    const resolved = resolveImportPath(filePath, specifier);
    if (resolved) scanFile(resolved, visited, depth + 1, headings, fakeHeadings);
  }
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

function routeFromPageFile(pageFile: string): string {
  const rel = path.relative(APP_ROOT, path.dirname(pageFile)).replace(/\\/g, '/');
  const segments = (rel === '.' ? [] : rel.split('/')).filter((seg) => !(seg.startsWith('(') && seg.endsWith(')'))); // route groups are organizational only
  return '/' + segments.join('/');
}

function findPageFiles(dir: string, out: string[]): void {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) findPageFiles(full, out);
    else if (entry.isFile() && entry.name === 'page.tsx') out.push(full);
  }
}

export function auditAllPages(): PageHeadingAudit[] {
  const pageFiles: string[] = [];
  findPageFiles(APP_ROOT, pageFiles);

  return pageFiles
    .map((pageFile) => {
      const headings: HeadingEntry[] = [];
      const fakeHeadings: FakeHeadingEntry[] = [];
      scanFile(pageFile, new Set(), 0, headings, fakeHeadings);

      const h1Count = headings.filter((h) => h.level === 1).length;
      const levelsPresent = new Set(headings.map((h) => h.level));
      const orphanLevels = [...levelsPresent].filter((level) => level > 1 && !levelsPresent.has(level - 1)).sort();

      return {
        route: routeFromPageFile(pageFile),
        file: path.relative(process.cwd(), pageFile).replace(/\\/g, '/'),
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
