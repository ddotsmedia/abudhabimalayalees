'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Skeleton } from '@/components/ui/skeleton';
import { CitationDirectoryChecklist } from '@/components/business-directory/citation-tracker-manager';

// SEO Phase 7.7 — the admin /admin/citations drill-down. Fully
// client-managed (own `trpc.admin.getCitationsByBusiness.useQuery`),
// same "thin server page.tsx + client manager component" split every
// other /admin/* page with real interactivity uses (see
// /admin/seo-audit's own comment on why IT is the one deliberate
// exception — this page, unlike that one, has real expand/collapse +
// mutation interactivity, so it follows the normal convention). Reuses
// the exact same `CitationDirectoryChecklist` the owner-facing
// /business-settings/citations page uses (both `seo.getCitationStatus`
// and `updateCitationStatus` already authorize admin callers too — see
// seo.ts's own `assertOwnerOrAdmin`) rather than a second, parallel
// admin-only implementation.
export function AdminCitationExplorer() {
  const [openId, setOpenId] = useState<string | null>(null);
  const { data, isLoading } = trpc.admin.getCitationsByBusiness.useQuery();

  if (isLoading || !data) return <Skeleton className="mt-6 h-64 rounded-lg" />;
  if (data.businesses.length === 0) {
    return <p className="mt-6 text-text-secondary">No published businesses yet.</p>;
  }

  return (
    <div className="mt-6 flex flex-col gap-2">
      {data.businesses.map((b) => {
        const open = openId === b.id;
        return (
          <div key={b.id} className="rounded-lg border border-border bg-card">
            <button
              type="button"
              onClick={() => setOpenId(open ? null : b.id)}
              aria-expanded={open}
              className="flex w-full items-center justify-between gap-2 rounded-lg px-4 py-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span>
                <span className="font-medium text-foreground">{b.name}</span>
                <span className="ml-2 text-xs text-text-secondary">{b.emirate}</span>
              </span>
              <span className="flex items-center gap-3">
                <span className="text-sm text-text-secondary">
                  {b.completedCount} / {data.totalDirectories} listed or verified
                  {b.touchedCount > b.completedCount && ` (${b.touchedCount} touched)`}
                </span>
                {open ? <ChevronUp className="size-4 text-text-secondary" /> : <ChevronDown className="size-4 text-text-secondary" />}
              </span>
            </button>
            {open && (
              <div className="border-t border-border p-4">
                <CitationDirectoryChecklist business={{ id: b.id, name: b.name }} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
