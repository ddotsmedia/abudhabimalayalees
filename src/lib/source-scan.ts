import fs from 'node:fs';
import path from 'node:path';

// SEO Phase 5.2 -- extracted from heading-audit.ts (SEO Phase 5.1) so the
// new image-alt-audit.ts can reuse the exact same "walk a page's real
// import graph, .tsx only, filter to imports actually used as JSX"
// approach rather than re-implementing (and potentially re-introducing
// the same false-positive classes 5.1's own test run already found and
// fixed: doc-comment markup, constant-only-import cross-contamination).
// See heading-audit.ts's own header comment for the full rationale on why
// this is a static source scan, not a live HTTP-fetch/HTML-parse audit.

export const SRC_ROOT = path.join(process.cwd(), 'src');
export const APP_ROOT = path.join(SRC_ROOT, 'app');
const MAX_IMPORT_DEPTH = 4;

// Captures: [1] "type " if a type-only import (skipped entirely -- no
// runtime JSX can come from it), [2] the import clause (default name
// and/or `{ named, imports }`), [3] the module specifier.
const IMPORT_RE = /^import\s+(type\s+)?([^'"]*?)\s+from\s+['"]([^'"]+)['"];?$/gm;

// SEO Phase 7.8 fix -- order matters here. Strip `//` line comments
// FIRST, then `/* */` block comments. Originally this ran block-first,
// which meant a `//` line comment containing a literal path-glob-looking
// substring -- this codebase's own established comment-prose style, e.g.
// "every other /admin/* page uses" -- got misread as the START of a real
// /* */ block comment. The block regex then searched forward (still
// non-greedy per match, but the match itself was bogus) for the next
// literal "*/" and found one far later in the file -- a real JSX
// comment's own closer -- silently swallowing every real heading in
// between, including the page's own <h1>. Confirmed on two real,
// currently-shipped pages this caused a false missingH1 audit flag on:
// src/app/business-settings/integrations/page.tsx and
// src/app/admin/seo-audit/page.tsx (both have exactly one real <h1>).
// Stripping line comments first removes the "/*"-looking substring
// (whole line, it's a real comment either way) before the block regex
// ever sees it.
export function stripComments(content: string): string {
  return content.replace(/(^|[^:])\/\/.*$/gm, '$1').replace(/\/\*[\s\S]*?\*\//g, ' ');
}

function resolveImportPath(fromFile: string, specifier: string): string | null {
  if (!specifier.startsWith('.') && !specifier.startsWith('@/')) return null; // skip node_modules/external packages
  const base = specifier.startsWith('@/') ? path.join(SRC_ROOT, specifier.slice(2)) : path.resolve(path.dirname(fromFile), specifier);
  // .tsx only -- a plain .ts util/lib file can't itself contain JSX, and
  // following its own imports too just risks pulling in unrelated
  // component files through shared type/constant re-exports.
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
// that file's own unrelated JSX into the importer's audit.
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

function scanFile(filePath: string, visited: Set<string>, depth: number, visitFile: (content: string, relFile: string) => void): void {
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

  visitFile(content, relFile);

  for (const match of content.matchAll(IMPORT_RE)) {
    const [, isTypeOnly, clause, specifier] = match;
    if (isTypeOnly) continue;
    if (!importedNamesUsedAsJsx(content, clause)) continue;
    const resolved = resolveImportPath(filePath, specifier);
    if (resolved) scanFile(resolved, visited, depth + 1, visitFile);
  }
}

// Walks `pageFile`'s own real import graph (up to 4 levels deep, .tsx
// only, imports filtered to ones actually rendered as JSX), calling
// `visitFile` once per reachable file with its comment-stripped content.
export function walkPageImportGraph(pageFile: string, visitFile: (content: string, relFile: string) => void): void {
  scanFile(pageFile, new Set(), 0, visitFile);
}

// Pages behind a login or for admins only: search engines never see them, so they are not part of an SEO report.
const PRIVATE_ROUTE = /^\/(?:admin|dashboard|profile|account|settings|business-settings|notifications|complete-profile|directory|reference|unsubscribe)(?:\/|$)/;

/** Public pages that show something. A page that only redirects (an old address) has no headings or images to check. */
export function findPageFiles(dir: string, out: string[]): void {
  const all: string[] = [];
  collectPageFiles(dir, all);
  out.push(...all.filter((f) => !PRIVATE_ROUTE.test(routeFromPageFile(f)) && /<[A-Z][\w.]*[\s/>]|<main\b/.test(stripComments(fs.readFileSync(f, 'utf-8')).replace(/Promise<[^;{]*/g, ''))));
}

function collectPageFiles(dir: string, out: string[]): void {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectPageFiles(full, out);
    else if (entry.isFile() && entry.name === 'page.tsx') out.push(full);
  }
}

export function routeFromPageFile(pageFile: string): string {
  const rel = path.relative(APP_ROOT, path.dirname(pageFile)).replace(/\\/g, '/');
  const segments = (rel === '.' ? [] : rel.split('/')).filter((seg) => !(seg.startsWith('(') && seg.endsWith(')'))); // route groups are organizational only
  return '/' + segments.join('/');
}

export function relFromCwd(filePath: string): string {
  return path.relative(process.cwd(), filePath).replace(/\\/g, '/');
}
