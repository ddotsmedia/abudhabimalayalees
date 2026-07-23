import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { createTRPCContext } from '@/server/trpc/trpc';
import { createCaller } from '@/server/trpc/root';

export const metadata: Metadata = { title: 'SEO Audit — NAP Consistency | Abu Dhabi Malayalees' };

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
  const audit = await caller.admin.getNapAudit();

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">SEO Audit — NAP Consistency</h1>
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
                </tr>
              ))}
            </tbody>
          </table>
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
