import { walkPageImportGraph, findPageFiles, routeFromPageFile, relFromCwd, APP_ROOT } from '@/lib/source-scan';

// SEO Phase 6.2 task 4/3/5 — same static source-scan posture as SEO
// Phase 5.1/5.2's heading/image-alt audits (see heading-audit.ts's own
// header comment for the full "why a source scan, not a live
// browser/Lighthouse check" rationale — unchanged here: no headless
// browser exists in this sandbox). Shares the same import-graph walk via
// `src/lib/source-scan.ts`.

const MIN_TOUCH_TARGET_PX = 48;
const TAILWIND_UNIT_PX = 4; // default Tailwind spacing scale (1 unit = 0.25rem), confirmed not overridden in this app's globals.css

// Matches <button ...>, <a ...>, <Link ...> opening tags (self-closing or
// not) — the three real interactive-element tags this app renders.
const INTERACTIVE_TAG_RE = /<(button|a|Link)\b((?:[^>"']|"[^"]*"|'[^']*')*?)\/?>/g;
const ARIA_LABEL_RE = /\baria-label\s*=/;
const CLASSNAME_RE = /\bclassName\s*=\s*"([^"]*)"/;
const SIZE_CLASS_RE = /\bsize-(\d+)\b/g;

function tailwindToPx(unit: number): number {
  return unit * TAILWIND_UNIT_PX;
}

// Smallest square dimension a button/link's own className resolves to,
// across every `size-N` (sets both width+height) or matched `w-N`+`h-N`
// pair found — the minimum across all matches, since an unprefixed
// (mobile-first, no breakpoint) Tailwind utility is the one that applies
// on an actual phone regardless of what a `sm:`/`md:`/`lg:`-prefixed
// override sets it to at a larger viewport.
function smallestSquareSizePx(className: string): number | null {
  let minPx: number | null = null;
  for (const match of className.matchAll(SIZE_CLASS_RE)) {
    const px = tailwindToPx(Number(match[1]));
    minPx = minPx === null ? px : Math.min(minPx, px);
  }
  const w = className.match(/\bw-(\d+)\b/);
  const h = className.match(/\bh-(\d+)\b/);
  if (w && h) {
    const px = Math.min(tailwindToPx(Number(w[1])), tailwindToPx(Number(h[1])));
    minPx = minPx === null ? px : Math.min(minPx, px);
  }
  return minPx;
}

export interface TouchTargetIssue {
  tag: string;
  file: string;
  sizePx: number;
}

export interface PageTouchTargetAudit {
  route: string;
  file: string;
  issues: TouchTargetIssue[];
  interactiveCount: number;
  hasAnyIssue: boolean;
}

// SEO Phase 6.2 task 4 — "buttons/links min 48x48px for mobile touch."
// Only flags a button/link that BOTH has an explicit small `size-N`/
// `w-N h-N` class AND carries `aria-label` — every icon-only interactive
// element in this codebase (checked before writing this) sets
// `aria-label` for accessibility, so that combination reliably targets
// "icon-only button with no visible text content," not a normal
// text+padding button (which naturally clears 48px height via padding
// and needs no explicit size class at all, and isn't flaggable via a
// static regex scan of its opening tag alone). A text button with a
// small explicit size class but no `aria-label` isn't flagged — a real
// but rarer case this heuristic can't reliably distinguish from a
// deliberately compact inline text link without evaluating rendered
// layout.
export function auditAllPagesForTouchTargets(): PageTouchTargetAudit[] {
  const pageFiles: string[] = [];
  findPageFiles(APP_ROOT, pageFiles);

  return pageFiles
    .map((pageFile) => {
      const issues: TouchTargetIssue[] = [];
      let interactiveCount = 0;

      walkPageImportGraph(pageFile, (content, relFile) => {
        for (const match of content.matchAll(INTERACTIVE_TAG_RE)) {
          const tag = match[1];
          const attrs = match[2];
          interactiveCount++;
          if (!ARIA_LABEL_RE.test(attrs)) continue;

          const classNameMatch = attrs.match(CLASSNAME_RE);
          if (!classNameMatch) continue;
          const sizePx = smallestSquareSizePx(classNameMatch[1]);
          if (sizePx !== null && sizePx < MIN_TOUCH_TARGET_PX) {
            issues.push({ tag, file: relFile, sizePx });
          }
        }
      });

      return {
        route: routeFromPageFile(pageFile),
        file: relFromCwd(pageFile),
        issues,
        interactiveCount,
        hasAnyIssue: issues.length > 0,
      };
    })
    .sort((a, b) => Number(b.hasAnyIssue) - Number(a.hasAnyIssue) || a.route.localeCompare(b.route));
}

const FIXED_WIDTH_RE = /\bw-\[(\d+)px\]/g;
// A 320px viewport (the task's own literal mobile breakpoint) minus a
// little slack for real-world scrollbar/body-margin variance — anything
// wider than this, fixed, is a genuine horizontal-scroll risk.
const OVERFLOW_RISK_PX = 300;

export interface OverflowRiskIssue {
  widthPx: number;
  file: string;
  hasOverflowContainer: boolean;
}

export interface PageOverflowAudit {
  route: string;
  file: string;
  issues: OverflowRiskIssue[];
  hasAnyIssue: boolean;
}

// SEO Phase 6.2 task 3 — "confirm all pages work on 320px... without
// horizontal scroll." A real per-viewport check needs an actual browser
// (same standing limitation as every prior SEO phase's own Lighthouse/
// PageSpeed disclosure) — this is a static heuristic instead: flag any
// fixed-pixel arbitrary-value width (`w-[Npx]`) wider than a 320px
// viewport can hold. `hasOverflowContainer` records whether the SAME
// file also contains `overflow-x-auto` anywhere — a real, if imprecise,
// signal that the fixed width is a deliberately horizontally-scrollable
// element (e.g. a wide admin table in its own scroll container, this
// app's own established pattern for exactly this), not an accidental
// page-level overflow. Both are reported; a `true` doesn't guarantee the
// wrapper actually contains this specific element, and a `false` doesn't
// guarantee real overflow — an admin reviewing a flagged hit still needs
// to eyeball it, same posture as every other heuristic audit on this
// page (e.g. the NAP audit's own "possible duplicate name").
export function auditAllPagesForOverflowRisk(): PageOverflowAudit[] {
  const pageFiles: string[] = [];
  findPageFiles(APP_ROOT, pageFiles);

  return pageFiles
    .map((pageFile) => {
      const issues: OverflowRiskIssue[] = [];

      walkPageImportGraph(pageFile, (content, relFile) => {
        const hasOverflowContainer = content.includes('overflow-x-auto');
        for (const match of content.matchAll(FIXED_WIDTH_RE)) {
          const widthPx = Number(match[1]);
          if (widthPx > OVERFLOW_RISK_PX) {
            issues.push({ widthPx, file: relFile, hasOverflowContainer });
          }
        }
      });

      return {
        route: routeFromPageFile(pageFile),
        file: relFromCwd(pageFile),
        issues,
        hasAnyIssue: issues.some((i) => !i.hasOverflowContainer),
      };
    })
    .sort((a, b) => Number(b.hasAnyIssue) - Number(a.hasAnyIssue) || a.route.localeCompare(b.route));
}
