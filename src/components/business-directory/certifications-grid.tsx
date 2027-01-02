'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Award, Search } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { CERTIFICATE_CATEGORY_VALUES } from '@/server/db/schema/enums';

type CertificateCategory = (typeof CERTIFICATE_CATEGORY_VALUES)[number];

// Business Directory Phase 8.4 task 3 — category-colored `border-l-4`
// per the brief's own literal color assignments (quality=blue,
// safety=red, environmental=green); `industry_specific`/`other` had no
// brief color, so purple/gray were picked as the two remaining
// visually-distinct-from-the-other-three and from-each-other options
// (see BLOCKERS.md #152). Plain Tailwind palette utilities, not new
// theme tokens — this codebase already has raw-palette precedent
// (`text-blue-600` elsewhere on this same page) rather than every
// color needing a `--color-*` CSS variable.
export const CERTIFICATE_CATEGORY_STYLES: Record<CertificateCategory, { border: string; chip: string; label: string }> = {
  quality: { border: 'border-l-blue-500', chip: 'bg-blue-500/10 text-blue-700', label: 'Quality' },
  safety: { border: 'border-l-red-500', chip: 'bg-red-500/10 text-red-700', label: 'Safety' },
  environmental: { border: 'border-l-green-500', chip: 'bg-green-500/10 text-green-700', label: 'Environmental' },
  industry_specific: { border: 'border-l-purple-500', chip: 'bg-purple-500/10 text-purple-700', label: 'Industry Specific' },
  other: { border: 'border-l-gray-400', chip: 'bg-gray-400/10 text-gray-600', label: 'Other' },
};

type CertificationRow = {
  id: string;
  name: string;
  issuer: string | null;
  logoUrl: string | null;
  expiryDate: Date | string | null;
  certificateCategory: CertificateCategory;
};

// Task 4 — expiry warnings derived at read time, never stored: `null`
// expiryDate means the task's own "(if provided)" — no warning at all,
// not an error state. Shared by this grid; the compact credential chip
// in credentials-badges.tsx deliberately does NOT surface this (see
// BLOCKERS.md #152 — that chip only shows an aggregate count, no single
// expiry date to attach a warning to without a redesign out of this
// phase's scope).
export function getExpiryStatus(expiryDate: Date | string | null): 'expired' | 'soon' | null {
  if (!expiryDate) return null;
  const date = new Date(expiryDate);
  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  if (date < now) return 'expired';
  if (date < in30Days) return 'soon';
  return null;
}

function ExpiryPill({ expiryDate }: { expiryDate: Date | string | null }) {
  const status = getExpiryStatus(expiryDate);
  if (status === 'expired') {
    return <span className="rounded-full bg-error/10 px-2 py-0.5 text-[11px] font-medium text-error">Expired</span>;
  }
  if (status === 'soon') {
    return <span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-[11px] font-medium text-blue-600">Expires soon</span>;
  }
  return null;
}

function formatExpiry(expiryDate: Date | string | null) {
  if (!expiryDate) return null;
  return new Date(expiryDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Task 3 — "/business-directory/[id] certifications section shows grid
// of cert cards (logo + issuer + expiry status), category-colored
// borders, sort by priority or expiry date, search/filter by
// certification type (ISO, FDA, etc.)." A distinct section from
// credentials-badges.tsx's `CredentialsCardGrid` (that one is the
// summary tile grid across all six Phase 8.3 credentials, only ever
// showing a bare certification *count*) — this is the actual per-
// certification detail grid the count chip was always missing a
// destination for. `search`/`sortBy` are both passed straight through
// to `getCertifications` as query params (server-side filter/sort, see
// that procedure's own comment) so changing either just changes the
// react-query cache key — no client-side re-filtering of an
// already-fetched array.
export function CertificationsGrid({ businessId }: { businessId: string }) {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'priority' | 'expiry'>('priority');
  const { data, isLoading } = trpc.businesses.getCertifications.useQuery({
    businessId,
    search: search.trim() || undefined,
    sortBy,
  });
  const rows = (data as CertificationRow[] | undefined) ?? [];

  // Unlike BusinessServicesDisplay right above it on the same page,
  // this section stays mounted even with zero certifications and no
  // active search — an owner with zero certs but a visitor mid-typing
  // a search still needs the search box to be there to clear it. It
  // only fully hides when there's nothing at all to show (no data yet
  // loaded, not loading, not searching) — same "don't show empty
  // scaffolding" instinct as everywhere else in this app, balanced
  // against the search box's own usefulness.
  if (!isLoading && rows.length === 0 && !search) return null;

  return (
    <div className="mt-4 rounded-lg border border-border bg-card p-6">
      <div className="flex items-center gap-2">
        <Award className="size-5 text-gold" strokeWidth={1.75} />
        <h2 className="font-heading text-lg font-semibold text-foreground">Certifications</h2>
      </div>

      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-secondary" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search certifications (ISO, FDA...)"
            className="pl-9"
          />
        </div>
        <Select value={sortBy} onValueChange={(v) => v && setSortBy(v as typeof sortBy)}>
          <SelectTrigger aria-label="Sort by" className="h-9 w-full rounded-lg bg-background text-sm sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="priority">Sort: Priority</SelectItem>
            <SelectItem value="expiry">Sort: Expiry Date</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {isLoading ? (
          <Skeleton className="h-24 rounded-lg sm:col-span-2" />
        ) : rows.length === 0 ? (
          <p className="text-sm text-text-secondary sm:col-span-2">No certifications match &ldquo;{search}&rdquo;.</p>
        ) : (
          rows.map((cert) => {
            const style = CERTIFICATE_CATEGORY_STYLES[cert.certificateCategory];
            const expiryText = formatExpiry(cert.expiryDate);
            return (
              <div
                key={cert.id}
                className={`flex items-start gap-3 rounded-lg border border-border ${style.border} border-l-4 bg-background p-3.5`}
              >
                {cert.logoUrl ? (
                  <div className="relative size-12 shrink-0 overflow-hidden rounded-md border border-border">
                    <Image src={cert.logoUrl} alt={cert.name} fill sizes="48px" className="object-cover" />
                  </div>
                ) : (
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-md bg-muted">
                    <Award className="size-5 text-gold" strokeWidth={1.75} />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">{cert.name}</p>
                  {cert.issuer && <p className="truncate text-xs text-text-secondary">{cert.issuer}</p>}
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${style.chip}`}>{style.label}</span>
                    <ExpiryPill expiryDate={cert.expiryDate} />
                  </div>
                  {expiryText && <p className="mt-1 text-[11px] text-text-secondary">Expires {expiryText}</p>}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
