'use client';

import Link from 'next/link';
import { CheckCircle2, ExternalLink, ListChecks } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type MyBusiness = { id: string; name: string };

const STATUS_LABELS: Record<string, string> = {
  not_submitted: 'Not submitted',
  submitted: 'Submitted',
  listed: 'Listed',
  verified: 'Verified',
  needs_update: 'Needs update',
};

const STATUS_VALUES = ['not_submitted', 'submitted', 'listed', 'verified', 'needs_update'] as const;

const CATEGORY_LABELS: Record<string, string> = { maps: 'Maps', social: 'Social', review: 'Review sites' };

// SEO Phase 7.7 — the citation checklist for one business, shared
// between the owner-facing /business-settings/citations page (below)
// and the admin /admin/citations drill-down (`seo.getCitationStatus`/
// `updateCitationStatus` both authorize owner OR admin identically —
// see seo.ts's own `assertOwnerOrAdmin`), so this is the one real
// implementation rather than two near-duplicate ones. Every status
// here is a plain owner/admin-reported toggle — this app has no
// infrastructure to scrape/verify a third-party listing, disclosed
// directly in this component's own copy rather than implied to be
// automatic.
export function CitationDirectoryChecklist({ business }: { business: MyBusiness }) {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.seo.getCitationStatus.useQuery({ businessId: business.id });
  const update = trpc.seo.updateCitationStatus.useMutation({
    onSuccess: () => utils.seo.getCitationStatus.invalidate({ businessId: business.id }),
  });

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-semibold text-foreground">{business.name}</h2>
        {data && (
          <span className="text-sm text-text-secondary">
            {data.completedCount} / {data.totalDirectories} listed or verified
          </span>
        )}
      </div>

      {isLoading || !data ? (
        <Skeleton className="h-40 rounded-lg" />
      ) : (
        <div className="flex flex-col divide-y divide-border">
          {data.directories.map((dir) => (
            <div key={dir.key} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                    {dir.name}
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-normal text-text-secondary">
                      {CATEGORY_LABELS[dir.category] ?? dir.category}
                    </span>
                  </p>
                  <p className="mt-0.5 max-w-md text-xs text-text-secondary">{dir.description}</p>
                  <div className="mt-1 flex flex-wrap gap-3 text-xs">
                    {dir.searchUrl && (
                      <a href={dir.searchUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-gold hover:underline">
                        Find your listing <ExternalLink className="size-3" />
                      </a>
                    )}
                    <a href={dir.submitUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-gold hover:underline">
                      Add / manage your listing <ExternalLink className="size-3" />
                    </a>
                  </div>
                </div>
                <Select
                  value={dir.status}
                  onValueChange={(v) => v && update.mutate({ businessId: business.id, directoryKey: dir.key, status: v as (typeof STATUS_VALUES)[number] })}
                >
                  <SelectTrigger aria-label="Listing status" className="h-9 w-full max-w-[160px] rounded-lg bg-background text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_VALUES.map((v) => (
                      <SelectItem key={v} value={v}>
                        {STATUS_LABELS[v]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ))}
        </div>
      )}
      {update.error && (
        <p role="alert" className="text-sm text-error">
          {update.error.message}
        </p>
      )}
    </div>
  );
}

export function CitationTrackerManager() {
  const { data: myBusinesses, isLoading } = trpc.businesses.getMyBusinesses.useQuery();

  if (isLoading) return <Skeleton className="h-48 rounded-lg" />;

  const list = (myBusinesses as MyBusiness[] | undefined) ?? [];
  if (list.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-8 text-center shadow-sm">
        <ListChecks className="size-8 text-text-secondary" strokeWidth={1.5} />
        <p className="text-text-secondary">You don&apos;t have any registered businesses yet.</p>
        <Button render={<Link href="/business-register" />} className="bg-gold text-gold-foreground hover:bg-gold/85">
          Register a business
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start gap-2 rounded-lg bg-muted/40 p-4 text-sm text-text-secondary">
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
        <span>
          Statuses here are self-reported — this app has no automated way to verify a listing on another company&apos;s
          website. Mark a directory as &quot;Listed&quot; once your business actually appears there, and
          &quot;Verified&quot; once you&apos;ve confirmed the details (name, address, phone) match what&apos;s on
          this profile.
        </span>
      </div>
      {list.map((business) => (
        <CitationDirectoryChecklist key={business.id} business={business} />
      ))}
    </div>
  );
}
