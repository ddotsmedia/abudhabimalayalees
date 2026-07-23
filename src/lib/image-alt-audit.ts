import { walkPageImportGraph, findPageFiles, routeFromPageFile, relFromCwd, APP_ROOT } from '@/lib/source-scan';

// SEO Phase 5.2 task 4 — "/admin/seo-audit scans for missing/empty alt
// attributes, flags images without alt." Same static source-scan posture
// as SEO Phase 5.1's heading-audit.ts (see that file's own header comment
// for the full "why a source scan, not a live HTML fetch" rationale) —
// shares its import-graph walk via `src/lib/source-scan.ts`.
//
// `next/image`'s `<Image>` component requires `alt` as a prop at the
// TypeScript level, so a literal `alt` attribute is never actually
// *absent* from a working `<Image>` — this scan's "missing" case is real
// only for raw `<img>` tags (which have no such compiler guarantee). What
// this genuinely catches for both `<img>` and `<Image>`: `alt=""` (an
// empty string literal) and the equivalent empty-expression forms
// (`alt={''}` / `alt={""}` / `alt={undefined}`) — exactly the class of
// bug this phase's own audit (task 1) found and fixed twice (the
// classifieds thumbnail selector, the local photo-preview form).
//
// One disclosed limitation, same honesty posture as heading-audit.ts:
// most `alt` values in this codebase are JSX expressions (`alt={business.
// name}`), whose actual runtime string this static scan cannot evaluate —
// it can only confirm an expression is present, not that it resolves to
// something descriptive. "Descriptive" (task 2's literal ask) is enforced
// at the call site by code review/convention (see PROMPTS.md's own
// write-up of every alt expression audited this phase), not by this tool.

const IMG_TAG_RE = /<(img|Image)\b((?:[^>"']|"[^"]*"|'[^']*')*?)\/?>/g;
const ALT_ATTR_RE = /\balt\s*=\s*(?:"([^"]*)"|\{([^}]*)\})/;
const EMPTY_EXPR_RE = /^\s*(''|""|undefined)\s*$/;

export interface ImageAltIssue {
  tag: 'img' | 'Image';
  file: string;
  issue: 'missing' | 'empty';
}

export interface PageImageAltAudit {
  route: string;
  file: string;
  issues: ImageAltIssue[];
  imageCount: number;
  hasAnyIssue: boolean;
}

export function auditAllPagesForImageAlt(): PageImageAltAudit[] {
  const pageFiles: string[] = [];
  findPageFiles(APP_ROOT, pageFiles);

  return pageFiles
    .map((pageFile) => {
      const issues: ImageAltIssue[] = [];
      let imageCount = 0;

      walkPageImportGraph(pageFile, (content, relFile) => {
        for (const match of content.matchAll(IMG_TAG_RE)) {
          const tag = match[1] as 'img' | 'Image';
          const attrs = match[2];
          imageCount++;

          const altMatch = attrs.match(ALT_ATTR_RE);
          if (!altMatch) {
            // `<Image>` always has `alt` at the type level -- if none was
            // found here, this is almost certainly a multi-line tag this
            // single-line-oriented regex didn't fully capture, not a real
            // compiled component missing a required prop. Only flag raw
            // `<img>`, which has no such compiler guarantee.
            if (tag === 'img') issues.push({ tag, file: relFile, issue: 'missing' });
            continue;
          }

          const literal = altMatch[1];
          const expr = altMatch[2];
          const isEmpty = (literal !== undefined && literal.trim() === '') || (expr !== undefined && EMPTY_EXPR_RE.test(expr));
          if (isEmpty) issues.push({ tag, file: relFile, issue: 'empty' });
        }
      });

      return {
        route: routeFromPageFile(pageFile),
        file: relFromCwd(pageFile),
        issues,
        imageCount,
        hasAnyIssue: issues.length > 0,
      };
    })
    .sort((a, b) => Number(b.hasAnyIssue) - Number(a.hasAnyIssue) || a.route.localeCompare(b.route));
}
