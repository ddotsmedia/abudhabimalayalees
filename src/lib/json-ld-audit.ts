import { walkPageImportGraph, findPageFiles, routeFromPageFile, relFromCwd, APP_ROOT } from '@/lib/source-scan';

// SEO Phase 7.3 task 1/2 — same static source-scan posture as SEO Phase
// 5.1/5.2/6.2's heading/image-alt/touch-target audits (see heading-
// audit.ts's own header comment for the "why a source scan" rationale —
// unchanged: no headless browser in this sandbox). Shares the same
// import-graph walk via `src/lib/source-scan.ts`.
//
// This only checks what's reliably checkable from source: how many
// `<script type="application/ld+json">` blocks a page renders (task 2's
// "at most 1-2 main schema types" guidance) and whether each one uses
// the shared `toJsonLdScriptProps` escaper rather than a hand-rolled
// duplicate (a real, previously-caught bug — see BLOCKERS.md: `/
// industries/[slug]/page.tsx` had its own inline `JSON.stringify(...)
// .replace(/</g, ...)` copy of that exact function's own logic, the
// very logic that function was originally extracted FROM). It cannot
// validate the actual JSON *content* — that requires real DB data,
// which `admin.getJsonLdAudit`'s own live-sample checks (see admin.ts)
// cover instead; the two halves are complementary, not redundant.
const SCRIPT_TAG_RE = /<script\s+type="application\/ld\+json"/g;
const SHARED_HELPER_NAME = 'toJsonLdScriptProps';
// Task 2's own literal guidance — flagged as a "consider consolidating"
// note, not a hard failure; a page with a genuinely distinct primary
// entity plus a real secondary collection (e.g. a business + its
// services ItemList) legitimately needs 2.
const MAX_RECOMMENDED_SCRIPTS = 2;

export interface PageJsonLdAudit {
  route: string;
  file: string;
  scriptCount: number;
  usesSharedHelperEverywhere: boolean;
  exceedsRecommendedCount: boolean;
  hasAnyIssue: boolean;
}

export function auditAllPagesForJsonLd(): PageJsonLdAudit[] {
  const pageFiles: string[] = [];
  findPageFiles(APP_ROOT, pageFiles);

  return pageFiles
    .map((pageFile) => {
      let scriptCount = 0;
      let sawHelperUsage = false;
      let sawRawScriptWithoutHelper = false;

      walkPageImportGraph(pageFile, (content) => {
        const matches = content.match(SCRIPT_TAG_RE);
        if (!matches) return;
        scriptCount += matches.length;
        const helperUsedInFile = content.includes(`${SHARED_HELPER_NAME}(`);
        if (helperUsedInFile) sawHelperUsage = true;
        // Heuristic (file-scoped, not per-tag, same honest limitation as
        // mobile-friendly-audit.ts's own `hasOverflowContainer` check):
        // a file with a JSON-LD script tag but zero references to the
        // shared helper anywhere in it is a real, catchable "not using
        // the safe escaper" signal — this is exactly the shape of bug
        // the industries page had.
        if (!helperUsedInFile) sawRawScriptWithoutHelper = true;
      });

      if (scriptCount === 0) {
        return {
          route: routeFromPageFile(pageFile),
          file: relFromCwd(pageFile),
          scriptCount: 0,
          usesSharedHelperEverywhere: true,
          exceedsRecommendedCount: false,
          hasAnyIssue: false,
        };
      }

      const usesSharedHelperEverywhere = sawHelperUsage && !sawRawScriptWithoutHelper;
      const exceedsRecommendedCount = scriptCount > MAX_RECOMMENDED_SCRIPTS;

      return {
        route: routeFromPageFile(pageFile),
        file: relFromCwd(pageFile),
        scriptCount,
        usesSharedHelperEverywhere,
        exceedsRecommendedCount,
        hasAnyIssue: !usesSharedHelperEverywhere || exceedsRecommendedCount,
      };
    })
    .filter((p) => p.scriptCount > 0)
    .sort((a, b) => Number(b.hasAnyIssue) - Number(a.hasAnyIssue) || a.route.localeCompare(b.route));
}
