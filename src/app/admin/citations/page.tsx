import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { createTRPCContext } from '@/server/trpc/trpc';
import { createCaller } from '@/server/trpc/root';
import { AdminCitationExplorer } from '@/components/admin/admin-citation-explorer';

export const metadata: Metadata = { title: 'Citation Tracker | Abu Dhabi Malayalees' };

const STATUS_LABELS: Record<string, string> = {
  not_submitted: 'Not submitted',
  submitted: 'Submitted',
  listed: 'Listed',
  verified: 'Verified',
  needs_update: 'Needs update',
};

// SEO Phase 7.7 — "/admin/citations showing current data, directory
// list, submission links, tracking." Overview stats fetched server-side
// (real, read-once data, same `createCaller` pattern /admin/seo-audit
// already uses for its own read-only tables) — the per-business
// drill-down + status toggles below need real client interactivity, so
// that part is `AdminCitationExplorer` (its own `trpc.admin.
// getCitationsByBusiness.useQuery`), same "server shell + client
// manager" split most other /admin/* pages use.
export default async function AdminCitationsPage() {
  const ctx = await createTRPCContext({ headers: await headers() });
  const caller = createCaller(ctx);
  const overview = await caller.admin.getCitationOverview();

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Citation Tracker</h1>
      <p className="mt-1 max-w-2xl text-sm text-text-secondary">
        Local-SEO citation coverage across {overview.publishedBusinessCount} published business
        {overview.publishedBusinessCount === 1 ? '' : 'es'} and {overview.totalDirectories} directories. Every status
        below is self-reported by the business owner or an admin — this app has no automated way to verify a
        listing on a third-party site.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {Object.entries(overview.statusCounts).map(([status, total]) => (
          <div key={status} className="rounded-lg border border-border bg-card p-4 text-center">
            <p className="font-heading text-2xl font-semibold text-foreground">{total}</p>
            <p className="text-xs text-text-secondary">{STATUS_LABELS[status] ?? status}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-text-secondary">
        {overview.touchedRows} of {overview.maxPossibleRows} possible (business &times; directory) combinations have
        ever been touched.
      </p>

      <AdminCitationExplorer />
    </div>
  );
}
