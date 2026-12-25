import { IndexNowButton } from '@/components/admin/index-now-button';
import Link from 'next/link';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { AlertTriangle, CheckCircle2, ExternalLink, MapPin } from 'lucide-react';
import { createTRPCContext } from '@/server/trpc/trpc';
import { createCaller } from '@/server/trpc/root';
import { getSiteUrl } from '@/lib/metadata';
import { NapVerifyButton } from '@/components/admin/nap-verify-button';
import { slugify } from '@/lib/emirate-slug';
import { UAE_EMIRATE_VALUES } from '@/server/db/schema/enums';

// SEO Phase 6.1 task 5 — thresholds are Google's own real Core Web
// Vitals "good" boundaries (the 75th-percentile value must be AT or
// BELOW these to pass). Google retired FID in favor of INP as of March
// 2024 — both are listed here since Next's own `useReportWebVitals` can
// still emit either depending on the client's cached `web-vitals`
// version (see web-vitals-reporter.tsx's own comment) — disclosed
// directly in this page's copy rather than silently pretending FID is
// still the current standard.
const VITALS_THRESHOLDS: Record<string, { good: number; unit: string; label: string }> = {
  LCP: { good: 2500, unit: 'ms', label: 'Largest Contentful Paint' },
  CLS: { good: 0.1, unit: '', label: 'Cumulative Layout Shift' },
  INP: { good: 200, unit: 'ms', label: 'Interaction to Next Paint (replaces FID)' },
  FID: { good: 100, unit: 'ms', label: 'First Input Delay (deprecated by Google, superseded by INP)' },
  FCP: { good: 1800, unit: 'ms', label: 'First Contentful Paint' },
  TTFB: { good: 800, unit: 'ms', label: 'Time to First Byte' },
};

function formatVitalValue(name: string, value: number): string {
  return name === 'CLS' ? value.toFixed(3) : `${Math.round(value)}ms`;
}

function pageSpeedUrl(path: string): string {
  return `https://pagespeed.web.dev/analysis?url=${encodeURIComponent(`${getSiteUrl()}${path}`)}&form_factor=mobile`;
}

// SEO Phase 7.3 task 4 — Google's own current, actively-maintained
// structured-data tool (not retired, unlike SEO Phase 6.2's Mobile-
// Friendly Test finding — Rich Results Test replaced the old separate
// Structured Data Testing Tool back in 2020 and is still the real
// current one).
function richResultsUrl(path: string): string {
  return `https://search.google.com/test/rich-results?url=${encodeURIComponent(`${getSiteUrl()}${path}`)}`;
}

export const metadata: Metadata = { title: 'SEO Audit — NAP Consistency | Abudhabi Malayalees' };

// SEO Phase 4.1 task 2 — a genuine Server Component, deliberately NOT
// this app's usual "thin page.tsx (metadata only) + 'use client'
// manager component fetching via trpc.*.useQuery" split every other
// /admin/* page uses (checked featured-businesses/vault-audit/reviews
// before writing this). That split exists everywhere else because
// those pages have real client interactivity to own — pagination,
// dialogs, forms, mutations. This page has none of that: `getNapAudit`
// is a single read-only query with no forms/mutations, and (per
// admin.ts's own comment on that procedure) no pagination either, since
// this app's real business count doesn't need it. A plain server-
// rendered table is the simpler, more correct fit here, not a
// stylistic deviation for its own sake.
//
// Fetches directly via `createCaller` against a real request-scoped
// tRPC context built from this real request's own headers/cookies —
// `admin.getNapAudit`'s own `adminProcedure` re-enforces the real
// role==='admin' check here too, same defense-in-depth posture
// admin/layout.tsx's own header comment documents for every other admin
// surface (the layout's redirect above this page is UX only, not the
// security boundary; this page would still 403 via adminProcedure even
// if it were somehow reached directly).
export default async function AdminSeoAuditPage() {
  const ctx = await createTRPCContext({ headers: await headers() });
  const caller = createCaller(ctx);
  const [audit, headingAudit, imageAltAudit, vitals, mobileAudit, jsonLdAudit, localSeoDashboard, citationOverview, searchAnalytics] = await Promise.all([
    caller.admin.getNapAudit(),
    caller.admin.getHeadingAudit(),
    caller.admin.getImageAltAudit(),
    caller.admin.getWebVitalsSummary(),
    caller.admin.getMobileFriendlyAudit(),
    caller.admin.getJsonLdAudit(),
    // SEO Phase 7.7 — Local SEO Dashboard widgets (task 4).
    caller.admin.getLocalSeoDashboard(),
    caller.admin.getCitationOverview(),
    // Algolia Search Engine (BLOCKERS.md #248) — real search-analytics
    // reporting, same "section on this existing admin tooling page"
    // pattern as every widget above.
    caller.admin.getSearchAnalyticsSummary(),
  ]);

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">SEO Audit</h1>
      <div className="my-4"><IndexNowButton /></div>

      <h2 className="mt-8 font-heading text-lg font-semibold text-foreground">NAP Consistency</h2>
      <p className="mt-1 max-w-2xl text-sm text-text-secondary">
        {audit.total} business{audit.total === 1 ? '' : 'es'} checked — {audit.flaggedCount} flagged for review.
        Name/Address/Phone (NAP) consistency across the web is a real local-SEO ranking signal. This is a
        read-only audit of existing data — nothing here is rewritten automatically; fix a flagged row manually
        via Businesses.
      </p>

      {audit.items.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-3 text-center">
          <CheckCircle2 className="size-10 text-success" strokeWidth={1.5} />
          <p className="text-text-secondary">No businesses to audit yet.</p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-text-secondary">
                <th className="px-4 py-3 font-medium">Business</th>
                <th className="px-4 py-3 font-medium">Phone</th>
                <th className="px-4 py-3 font-medium">Address</th>
                <th className="px-4 py-3 font-medium">Area / Emirate</th>
                <th className="px-4 py-3 font-medium">Issues</th>
                {/* SEO Phase 7.7 -- the new `businesses.napVerifiedAt`
                    manual-confirmation column, distinct from the "Issues"
                    column's own live-recomputed flags. */}
                <th className="px-4 py-3 font-medium">Admin Verified</th>
              </tr>
            </thead>
            <tbody>
              {audit.items.map((item) => (
                <tr key={item.id} className="border-b border-border last:border-b-0">
                  <td className="px-4 py-3 align-top font-medium text-foreground">
                    {item.name}
                    {item.status === 'draft' && <span className="ml-1.5 text-xs font-normal text-text-secondary">(draft)</span>}
                  </td>
                  <td className={`px-4 py-3 align-top ${item.phoneFormatInvalid ? 'text-error' : 'text-foreground'}`}>
                    {item.phone ?? <span className="text-text-secondary">—</span>}
                  </td>
                  <td className={`px-4 py-3 align-top ${item.addressIncomplete ? 'text-error' : 'text-foreground'}`}>
                    {item.address ?? <span className="text-text-secondary">—</span>}
                  </td>
                  <td className={`px-4 py-3 align-top ${item.addressIncomplete ? 'text-error' : 'text-foreground'}`}>
                    {item.area ?? <span className="text-text-secondary">(no area)</span>}, {item.emirate}
                  </td>
                  <td className="px-4 py-3 align-top">
                    {item.hasAnyIssue ? (
                      <div className="flex flex-wrap gap-1.5">
                        {item.phoneFormatInvalid && <IssueBadge label="Phone format" />}
                        {item.addressIncomplete && <IssueBadge label="Address incomplete" />}
                        {item.possibleDuplicateName && <IssueBadge label="Possible duplicate name" />}
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                        <CheckCircle2 className="size-3.5" /> Consistent
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 align-top">
                    <NapVerifyButton businessId={item.id} verifiedAt={item.napVerifiedAt} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="mt-12 font-heading text-lg font-semibold text-foreground">Heading Structure</h2>
      <p className="mt-1 max-w-2xl text-sm text-text-secondary">
        {headingAudit.total} page{headingAudit.total === 1 ? '' : 's'} scanned — {headingAudit.flaggedCount} flagged.
        A static scan of each page&apos;s own source plus every component it imports (up to 4 import levels deep) —
        not a rendered-DOM check. Flags a missing or duplicate H1, an orphan heading level (e.g. an H3 with no H2
        anywhere on the page), or an element visually styled like a heading (bold, large, <code>font-heading</code>)
        that isn&apos;t a real heading tag.
      </p>

      {headingAudit.pages.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-3 text-center">
          <CheckCircle2 className="size-10 text-success" strokeWidth={1.5} />
          <p className="text-text-secondary">No pages found.</p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-text-secondary">
                <th className="px-4 py-3 font-medium">Route</th>
                <th className="px-4 py-3 font-medium">H1 count</th>
                <th className="px-4 py-3 font-medium">Heading levels used</th>
                <th className="px-4 py-3 font-medium">Issues</th>
              </tr>
            </thead>
            <tbody>
              {headingAudit.pages.map((page) => (
                <tr key={page.route} className="border-b border-border last:border-b-0">
                  <td className="px-4 py-3 align-top font-medium text-foreground">{page.route || '/'}</td>
                  <td className={`px-4 py-3 align-top ${page.h1Count === 1 ? 'text-foreground' : 'text-error'}`}>{page.h1Count}</td>
                  <td className="px-4 py-3 align-top text-foreground">
                    {[...new Set(page.headings.map((h) => h.level))].sort().map((level) => `H${level}`).join(', ') || '—'}
                  </td>
                  <td className="px-4 py-3 align-top">
                    {page.hasAnyIssue ? (
                      <div className="flex flex-wrap gap-1.5">
                        {page.missingH1 && <IssueBadge label="Missing H1" />}
                        {page.multipleH1 && <IssueBadge label={`Multiple H1s (${page.h1Count})`} />}
                        {page.orphanLevels.map((level) => (
                          <IssueBadge key={level} label={`Orphan H${level} (no H${level - 1})`} />
                        ))}
                        {page.fakeHeadings.length > 0 && <IssueBadge label={`${page.fakeHeadings.length} fake heading style`} />}
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                        <CheckCircle2 className="size-3.5" /> Consistent
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="mt-12 font-heading text-lg font-semibold text-foreground">Image Alt Text</h2>
      <p className="mt-1 max-w-2xl text-sm text-text-secondary">
        {imageAltAudit.total} page{imageAltAudit.total === 1 ? '' : 's'} scanned — {imageAltAudit.flaggedCount} flagged.
        Same static source scan as Heading Structure above. Flags a raw <code>&lt;img&gt;</code> with no{' '}
        <code>alt</code> attribute at all, or any image (<code>&lt;img&gt;</code> or <code>&lt;Image&gt;</code>)
        whose <code>alt</code> is an empty string. Can&apos;t verify that a present, non-empty{' '}
        <code>alt</code> is actually descriptive — that&apos;s reviewed at the code level, not by this tool.
      </p>

      {imageAltAudit.pages.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-3 text-center">
          <CheckCircle2 className="size-10 text-success" strokeWidth={1.5} />
          <p className="text-text-secondary">No pages found.</p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-text-secondary">
                <th className="px-4 py-3 font-medium">Route</th>
                <th className="px-4 py-3 font-medium">Images found</th>
                <th className="px-4 py-3 font-medium">Issues</th>
              </tr>
            </thead>
            <tbody>
              {imageAltAudit.pages.map((page) => (
                <tr key={page.route} className="border-b border-border last:border-b-0">
                  <td className="px-4 py-3 align-top font-medium text-foreground">{page.route || '/'}</td>
                  <td className="px-4 py-3 align-top text-foreground">{page.imageCount}</td>
                  <td className="px-4 py-3 align-top">
                    {page.hasAnyIssue ? (
                      <div className="flex flex-wrap gap-1.5">
                        {page.issues.map((issue, i) => (
                          <IssueBadge key={i} label={`<${issue.tag}> ${issue.issue} alt`} />
                        ))}
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                        <CheckCircle2 className="size-3.5" /> Consistent
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="mt-12 font-heading text-lg font-semibold text-foreground">Core Web Vitals</h2>
      <p className="mt-1 max-w-2xl text-sm text-text-secondary">
        Real visitor measurements from the last {vitals.windowDays} days, collected via `next/web-vitals` and
        aggregated at the 75th percentile — the same methodology Google&apos;s own Core Web Vitals report uses (a
        page &quot;passes&quot; when its p75 is at or below the good threshold, not its average). Low real traffic
        means some rows may have very few samples — treat a metric with a small sample count as a preview, not a
        confident verdict.
      </p>

      {vitals.metrics.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-lg border border-border py-16 text-center">
          <AlertTriangle className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No Core Web Vitals recorded yet — data appears once real visitors load pages.</p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-text-secondary">
                <th className="px-4 py-3 font-medium">Metric</th>
                <th className="px-4 py-3 font-medium">p75 (target)</th>
                <th className="px-4 py-3 font-medium">Avg</th>
                <th className="px-4 py-3 font-medium">Samples</th>
                <th className="px-4 py-3 font-medium">Good / Poor</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {vitals.metrics.map((m) => {
                const threshold = VITALS_THRESHOLDS[m.name];
                const passing = threshold ? m.p75 <= threshold.good : null;
                return (
                  <tr key={m.name} className="border-b border-border last:border-b-0">
                    <td className="px-4 py-3 align-top font-medium text-foreground">
                      {m.name}
                      {threshold && <span className="ml-1.5 text-xs font-normal text-text-secondary">{threshold.label}</span>}
                    </td>
                    <td className="px-4 py-3 align-top text-foreground">
                      {formatVitalValue(m.name, m.p75)}
                      {threshold && (
                        <span className="ml-1 text-xs text-text-secondary">
                          (target &le; {formatVitalValue(m.name, threshold.good)})
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top text-foreground">{formatVitalValue(m.name, m.avg)}</td>
                    <td className="px-4 py-3 align-top text-foreground">{m.count}</td>
                    <td className="px-4 py-3 align-top text-foreground">
                      {m.goodCount} / {m.poorCount}
                    </td>
                    <td className="px-4 py-3 align-top">
                      {passing === null ? (
                        <span className="text-text-secondary">—</span>
                      ) : passing ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                          <CheckCircle2 className="size-3.5" /> Good
                        </span>
                      ) : (
                        <IssueBadge label="Needs improvement" />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-2 rounded-lg border border-border bg-muted/20 p-4">
        <p className="text-sm font-medium text-foreground">Run a live Google PageSpeed Insights audit</p>
        <div className="flex flex-wrap gap-3">
          {[
            { label: 'Homepage', path: '/' },
            { label: 'Member Directory', path: '/directory' },
            { label: 'Business Directory', path: '/business-directory' },
            { label: 'Classifieds', path: '/classifieds' },
            { label: 'Jobs Board', path: '/jobs' },
          ].map(({ label, path }) => (
            <a
              key={path}
              href={pageSpeedUrl(path)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm font-medium text-gold-text hover:underline"
            >
              {label}
              <ExternalLink className="size-3.5" />
            </a>
          ))}
        </div>
      </div>

      <h2 className="mt-12 font-heading text-lg font-semibold text-foreground">Mobile-Friendliness</h2>
      <p className="mt-1 max-w-2xl text-sm text-text-secondary">
        Google retired its standalone Mobile-Friendly Test tool in December 2023 — mobile usability is now assessed
        via PageSpeed Insights (the mobile-form-factor links above already cover this) and Search Console&apos;s
        Mobile Usability report. Below is a static scan of this app&apos;s own source: {mobileAudit.touchTargetTotal}{' '}
        page{mobileAudit.touchTargetTotal === 1 ? '' : 's'} scanned for touch-target size —{' '}
        {mobileAudit.touchTargetFlaggedCount} flagged with at least one interactive element under the 48&times;48px
        minimum. A flag can be a false positive for a desktop-only element hidden on mobile (this scan can&apos;t
        see ancestor responsive-visibility classes) — reviewed individually, not auto-fixed. Separately,{' '}
        {mobileAudit.overflowFlaggedCount} page{mobileAudit.overflowFlaggedCount === 1 ? '' : 's'} flagged for a
        fixed width wider than a 320px viewport with no <code>overflow-x-auto</code> container found in the same
        file.
      </p>

      {mobileAudit.touchTargetPages.filter((p) => p.hasAnyIssue).length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-lg border border-border py-16 text-center">
          <CheckCircle2 className="size-10 text-success" strokeWidth={1.5} />
          <p className="text-text-secondary">No touch-target issues found.</p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-text-secondary">
                <th className="px-4 py-3 font-medium">Route</th>
                <th className="px-4 py-3 font-medium">Interactive elements</th>
                <th className="px-4 py-3 font-medium">Undersized touch targets</th>
              </tr>
            </thead>
            <tbody>
              {mobileAudit.touchTargetPages
                .filter((p) => p.hasAnyIssue)
                .map((page) => (
                  <tr key={page.route} className="border-b border-border last:border-b-0">
                    <td className="px-4 py-3 align-top font-medium text-foreground">{page.route || '/'}</td>
                    <td className="px-4 py-3 align-top text-foreground">{page.interactiveCount}</td>
                    <td className="px-4 py-3 align-top">
                      <div className="flex flex-wrap gap-1.5">
                        {page.issues.map((issue, i) => (
                          <IssueBadge key={i} label={`<${issue.tag}> ${issue.sizePx}px (${issue.file.split('/').pop()})`} />
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {mobileAudit.overflowPages.length > 0 && (
        <div className="mt-6 overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-text-secondary">
                <th className="px-4 py-3 font-medium">Route</th>
                <th className="px-4 py-3 font-medium">Fixed widths found</th>
              </tr>
            </thead>
            <tbody>
              {mobileAudit.overflowPages.map((page) => (
                <tr key={page.route} className="border-b border-border last:border-b-0">
                  <td className="px-4 py-3 align-top font-medium text-foreground">{page.route || '/'}</td>
                  <td className="px-4 py-3 align-top">
                    <div className="flex flex-wrap gap-1.5">
                      {page.issues.map((issue, i) => (
                        <span
                          key={i}
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                            issue.hasOverflowContainer ? 'bg-success/10 text-success' : 'bg-error/10 text-error'
                          }`}
                        >
                          {issue.widthPx}px{issue.hasOverflowContainer ? ' (in overflow-x-auto)' : ''}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="mt-12 font-heading text-lg font-semibold text-foreground">JSON-LD Structured Data</h2>
      <p className="mt-1 max-w-2xl text-sm text-text-secondary">
        {jsonLdAudit.sourceAudit.length} page{jsonLdAudit.sourceAudit.length === 1 ? '' : 's'} emit JSON-LD —{' '}
        {jsonLdAudit.sourceFlaggedCount} flagged (not using the shared, XSS-safe escaper, or emitting more than the
        recommended 1-2 schema blocks). Below that, a live check: one real sample per schema type run through the
        actual builder function and validated against schema.org&apos;s own minimum required fields — not a full
        re-implementation of Google&apos;s Rich Results Test (the links further down are for that).
      </p>

      {jsonLdAudit.sourceAudit.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-lg border border-border py-16 text-center">
          <AlertTriangle className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No pages emit JSON-LD yet.</p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-text-secondary">
                <th className="px-4 py-3 font-medium">Route</th>
                <th className="px-4 py-3 font-medium">Script blocks</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {jsonLdAudit.sourceAudit.map((page) => (
                <tr key={page.route} className="border-b border-border last:border-b-0">
                  <td className="px-4 py-3 align-top font-medium text-foreground">{page.route || '/'}</td>
                  <td className="px-4 py-3 align-top text-foreground">{page.scriptCount}</td>
                  <td className="px-4 py-3 align-top">
                    {page.hasAnyIssue ? (
                      <div className="flex flex-wrap gap-1.5">
                        {!page.usesSharedHelperEverywhere && <IssueBadge label="Not using shared escaper" />}
                        {page.exceedsRecommendedCount && <IssueBadge label={`${page.scriptCount} schema blocks (recommended max 2)`} />}
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                        <CheckCircle2 className="size-3.5" /> Consistent
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-6 overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-left text-text-secondary">
              <th className="px-4 py-3 font-medium">Schema type</th>
              <th className="px-4 py-3 font-medium">Page</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {jsonLdAudit.liveChecks.map((check) => (
              <tr key={check.type} className="border-b border-border last:border-b-0">
                <td className="px-4 py-3 align-top font-medium text-foreground">{check.type}</td>
                <td className="px-4 py-3 align-top text-foreground">{check.page}</td>
                <td className="px-4 py-3 align-top">
                  {!check.sampleAvailable ? (
                    <span className="text-text-secondary">No real sample data yet</span>
                  ) : check.valid ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                      <CheckCircle2 className="size-3.5" /> Valid
                    </span>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {check.errors.map((err, i) => (
                        <IssueBadge key={i} label={err} />
                      ))}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex flex-col gap-2 rounded-lg border border-border bg-muted/20 p-4">
        <p className="text-sm font-medium text-foreground">Run a live Google Rich Results Test</p>
        <div className="flex flex-wrap gap-3">
          {[
            { label: 'Member Directory', path: '/directory' },
            { label: 'Business Directory', path: '/business-directory' },
            { label: 'Classifieds', path: '/classifieds' },
            { label: 'News', path: '/news' },
          ].map(({ label, path }) => (
            <a
              key={path}
              href={richResultsUrl(path)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm font-medium text-gold-text hover:underline"
            >
              {label}
              <ExternalLink className="size-3.5" />
            </a>
          ))}
        </div>
      </div>

      {/* SEO Phase 7.7 task 4 — Local SEO Dashboard. All three widgets
          reuse real, already-established data sources (see admin.ts's
          own `getLocalSeoDashboard`/`getCitationOverview` comments) —
          businesses-by-emirate off `businesses.emirate` (Business
          Directory Phase 10.1), completeness off
          `computeBusinessCompletenessScore` (Registration Phase 7.1,
          not a second scoring function), citation coverage off the new
          `business_citations` table. */}
      <h2 className="mt-12 font-heading text-lg font-semibold text-foreground">Local SEO Dashboard</h2>
      <p className="mt-1 max-w-2xl text-sm text-text-secondary">
        {localSeoDashboard.totalPublished} published business{localSeoDashboard.totalPublished === 1 ? '' : 'es'}.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-border p-4">
          <h3 className="flex items-center gap-1.5 font-medium text-foreground">
            <MapPin className="size-4" />
            Businesses by Emirate
          </h3>
          {localSeoDashboard.byEmirate.length === 0 ? (
            <p className="mt-3 text-sm text-text-secondary">No published businesses yet.</p>
          ) : (
            <div className="mt-3 flex flex-col gap-2">
              {localSeoDashboard.byEmirate.map((e) => (
                <div key={e.emirate} className="flex items-center gap-2 text-sm">
                  {/* Real `businesses.emirate` is free text (Business
                      Directory Phase 10.1's own schema comment), so a
                      row's value isn't guaranteed to be one of the 7
                      canonical emirates the new landing pages cover --
                      only link when it actually is one, else show plain
                      text rather than a link that would 404. */}
                  {(UAE_EMIRATE_VALUES as readonly string[]).includes(e.emirate) ? (
                    <Link
                      href={`/business-directory/emirates/${slugify(e.emirate)}`}
                      target="_blank"
                      className="w-32 shrink-0 truncate text-foreground hover:text-gold hover:underline"
                    >
                      {e.emirate}
                    </Link>
                  ) : (
                    <span className="w-32 shrink-0 truncate text-foreground">{e.emirate}</span>
                  )}
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-gold"
                      style={{ width: `${Math.max(4, (e.total / localSeoDashboard.byEmirate[0].total) * 100)}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-text-secondary">{e.total}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-border p-4">
          <h3 className="font-medium text-foreground">Profile Completeness Distribution</h3>
          <div className="mt-3 flex flex-col gap-2">
            {Object.entries(localSeoDashboard.completenessDistribution).map(([band, total]) => (
              <div key={band} className="flex items-center gap-2 text-sm">
                <span className="w-16 shrink-0 text-text-secondary">{band}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-gold"
                    style={{ width: `${localSeoDashboard.totalPublished > 0 ? Math.max(total > 0 ? 4 : 0, (total / localSeoDashboard.totalPublished) * 100) : 0}%` }}
                  />
                </div>
                <span className="w-8 text-right text-text-secondary">{total}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-1 border-t border-border pt-3 text-sm">
            <p className="text-foreground">Action items:</p>
            <p className="text-text-secondary">{localSeoDashboard.actionItems.missingLogoCount} businesses missing a logo/photo</p>
            <p className="text-text-secondary">{localSeoDashboard.actionItems.missingDescriptionCount} businesses missing a description</p>
            <p className="text-text-secondary">{localSeoDashboard.actionItems.missingHoursCount} businesses missing business hours</p>
            {/* Honest disclosure, not a fabricated metric -- see this
                phase's own BLOCKERS.md entry: `businesses` has no
                `postalCode` column at all (only the distinct
                `postalAddress` PO-Box-style field), and UAE physical
                addresses generally don't use postal codes anyway. */}
            <p className="text-text-secondary/70 italic">
              Postal code coverage is not tracked — this app has no `postalCode` field (UAE addresses generally
              don&apos;t use postal codes).
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-lg border border-border p-4">
        <h3 className="font-medium text-foreground">Citation Coverage</h3>
        <p className="mt-1 text-sm text-text-secondary">
          {citationOverview.statusCounts.listed + citationOverview.statusCounts.verified} of{' '}
          {citationOverview.maxPossibleRows} possible (business &times; directory) combinations are listed or verified
          across {citationOverview.totalDirectories} directories.
        </p>
        <Link href="/admin/citations" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-gold-text hover:underline">
          Open citation tracker
          <ExternalLink className="size-3.5" />
        </Link>
      </div>

      <h2 className="mt-12 font-heading text-lg font-semibold text-foreground">Search Analytics</h2>
      <p className="mt-1 max-w-2xl text-sm text-text-secondary">
        Real search activity from the last {searchAnalytics.windowDays} days ({searchAnalytics.totalSearches} total
        searches), logged from this app&apos;s own native search across businesses, jobs, and member profiles —{' '}
        <code className="rounded bg-muted px-1 py-0.5 text-xs">search_analytics_log</code>, a genuinely new table
        distinct from the pre-existing <code className="rounded bg-muted px-1 py-0.5 text-xs">search_query_log</code>{' '}
        (that one only logs a business search that returned at least one result, for its own separate &quot;popular
        searches&quot; suggestion feature — see BLOCKERS.md #248). This table logs every real search, including
        zero-result ones, across all 3 searchable entity types, regardless of whether Algolia is ever configured.
      </p>

      {searchAnalytics.totalSearches === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-lg border border-border py-16 text-center">
          <AlertTriangle className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No searches logged yet in the last {searchAnalytics.windowDays} days.</p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-lg border border-border p-4">
            <h3 className="font-medium text-foreground">Popular searches</h3>
            <p className="mt-1 text-xs text-text-secondary">Most-searched queries, all entity types.</p>
            {searchAnalytics.popular.length === 0 ? (
              <p className="mt-4 text-sm text-text-secondary">No repeated searches yet.</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-2">
                {searchAnalytics.popular.map((row, i) => (
                  <li key={`${row.entityType}-${row.query}-${i}`} className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate text-foreground">
                      {row.query} <span className="text-xs text-text-secondary">({row.entityType})</span>
                    </span>
                    <span className="shrink-0 text-text-secondary">{row.searchCount}&times;</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-lg border border-border p-4">
            <h3 className="font-medium text-foreground">No-results searches</h3>
            <p className="mt-1 text-xs text-text-secondary">
              Real queries with zero matches — a content/inventory gap signal, not a bug report.
            </p>
            {searchAnalytics.noResults.length === 0 ? (
              <div className="mt-4 flex items-center gap-2 text-sm text-success">
                <CheckCircle2 className="size-4" />
                No zero-result searches in this window.
              </div>
            ) : (
              <ul className="mt-3 flex flex-col gap-2">
                {searchAnalytics.noResults.map((row, i) => (
                  <li key={`${row.entityType}-${row.query}-${i}`} className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate text-foreground">
                      {row.query} <span className="text-xs text-text-secondary">({row.entityType})</span>
                    </span>
                    <span className="shrink-0 text-error">{row.searchCount}&times;</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-lg border border-border p-4">
            <h3 className="font-medium text-foreground">Search volume trend</h3>
            <p className="mt-1 text-xs text-text-secondary">Searches per day, all entity types combined.</p>
            {searchAnalytics.trend.length === 0 ? (
              <p className="mt-4 text-sm text-text-secondary">No trend data yet.</p>
            ) : (
              <div className="mt-3 flex flex-col gap-1.5">
                {searchAnalytics.trend.map((row) => {
                  const maxCount = Math.max(...searchAnalytics.trend.map((r) => r.searchCount), 1);
                  return (
                    <div key={row.day} className="flex items-center gap-2 text-xs">
                      <span className="w-20 shrink-0 text-text-secondary">{row.day}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-gold" style={{ width: `${Math.max(4, (row.searchCount / maxCount) * 100)}%` }} />
                      </div>
                      <span className="w-6 text-right text-text-secondary">{row.searchCount}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function IssueBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-error/10 px-2 py-0.5 text-xs font-medium text-error">
      <AlertTriangle className="size-3" />
      {label}
    </span>
  );
}
