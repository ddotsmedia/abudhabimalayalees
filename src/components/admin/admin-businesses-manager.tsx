'use client';

import { useEffect, useState } from 'react';
import { Search, Pencil, Trash2, Building2, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import type { ColumnDef } from '@tanstack/react-table';
import { trpc } from '@/lib/trpc/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BUSINESS_CATEGORY_VALUES, BUSINESS_VERIFICATION_STATUS_VALUES, BUSINESS_VERIFICATION_LEVEL_VALUES, BUSINESS_ATTRIBUTE_BADGE_VALUES } from '@/server/db/schema/enums';
import { ComplianceCheckList } from '@/components/admin/compliance-check-list';
import { AdminDataTable } from '@/components/admin/admin-data-table';

const STATUS_VALUES = ['draft', 'published'] as const;
const LICENSE_STATUS_LABELS: Record<'none' | 'pending' | 'verified', string> = {
  none: 'No license on file',
  pending: 'License pending review',
  verified: 'License verified',
};
type VerificationStatus = (typeof BUSINESS_VERIFICATION_STATUS_VALUES)[number];
const VERIFICATION_STATUS_LABELS: Record<VerificationStatus, string> = {
  unverified: 'Unverified',
  pending: 'Pending',
  verified: 'Verified',
  rejected: 'Rejected',
  suspended: 'Suspended',
};
const VERIFICATION_STATUS_COLORS: Record<VerificationStatus, string> = {
  unverified: 'text-text-secondary',
  pending: 'text-blue-600',
  verified: 'text-gold',
  rejected: 'text-error',
  suspended: 'text-error',
};

// Business Directory Phase 8.1 — the trust-tier column, distinct from
// the pending-request VERIFICATION_STATUS_* pair above.
type VerificationLevel = (typeof BUSINESS_VERIFICATION_LEVEL_VALUES)[number];
const VERIFICATION_LEVEL_LABELS: Record<VerificationLevel, string> = {
  unverified: 'Unverified',
  basic: 'Basic',
  advanced: 'Advanced',
  premium: 'Premium',
};
const VERIFICATION_LEVEL_COLORS: Record<VerificationLevel, string> = {
  unverified: 'text-text-secondary',
  basic: 'text-blue-600',
  advanced: 'text-gold',
  premium: 'text-gold-text font-semibold',
};

type Business = {
  id: string;
  name: string;
  category: (typeof BUSINESS_CATEGORY_VALUES)[number];
  description: string | null;
  logoUrl: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  website: string | null;
  area: string | null;
  address: string | null;
  emirate: string;
  isFeatured: boolean;
  status: (typeof STATUS_VALUES)[number];
  licenseStatus: 'none' | 'pending' | 'verified';
  verificationStatus: VerificationStatus;
  verificationNotes: string | null;
  businessHours: string | null;
  verificationLevel: VerificationLevel;
  // superjson (this app's tRPC transformer) round-trips Date columns as
  // real Date objects, not strings — matching every other timestamp
  // field's inferred type elsewhere in this codebase (e.g.
  // LicenseReviewPanel's `license.expiryDate`, which is never given a
  // manual string type at all).
  verificationCheckedAt: Date | null;
  addressVerifiedAt: Date | null;
};

export function AdminBusinessesManager() {
  const utils = trpc.useUtils();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<'all' | 'draft' | 'published' | 'pending'>('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<Business | null>(null);
  const [reviewingLicense, setReviewingLicense] = useState<Business | null>(null);
  const [reviewingVerification, setReviewingVerification] = useState<Business | null>(null);
  const [reviewingCompliance, setReviewingCompliance] = useState<Business | null>(null);

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  const { data, isLoading } = trpc.businesses.adminList.useQuery({
    page,
    search: search || undefined,
    status: statusFilter === 'draft' || statusFilter === 'published' ? statusFilter : undefined,
    verification: statusFilter === 'pending' ? 'pending' : undefined,
  });
  const setPublished = trpc.businesses.adminSetPublished.useMutation({
    onSuccess: (r, vars) => {
      utils.businesses.adminList.invalidate();
      setSelected(new Set());
      toast.success(`${r.updated} business${r.updated === 1 ? '' : 'es'} ${vars.published ? 'published' : 'unpublished'}`);
    },
    onError: (err) => toast.error(err.message),
  });
  const pageIds = (data?.items ?? []).map((b) => b.id);
  const allSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
  const toggleOne = (id: string) => setSelected((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(pageIds));

  const updateBusiness = trpc.businesses.adminUpdate.useMutation({
    onSuccess: () => {
      utils.businesses.adminList.invalidate();
      setEditing(null);
      toast.success('Business updated');
    },
    onError: (err) => toast.error(err.message),
  });
  const deleteBusiness = trpc.businesses.adminDelete.useMutation({
    onSuccess: () => {
      utils.businesses.adminList.invalidate();
      toast.success('Business deleted');
    },
    onError: (err) => toast.error(err.message),
  });

  // Admin Panel Upgrade V2 — column defs for the shared AdminDataTable.
  // Splits the old single crammed status line (category · area · status
  // · verification · tier · license) into real columns.
  const columns: ColumnDef<Business, unknown>[] = [
    {
      id: 'select',
      header: () => <input type="checkbox" aria-label="Select all on this page" checked={allSelected} onChange={toggleAll} className="size-4" />,
      enableSorting: false,
      cell: ({ row }) => <input type="checkbox" aria-label={`Select ${row.original.name}`} checked={selected.has(row.original.id)} onChange={() => toggleOne(row.original.id)} className="size-4" />,
    },
    {
      id: 'name',
      accessorKey: 'name',
      header: 'Name',
      cell: ({ row }) => <p className="truncate font-medium text-foreground">{row.original.name}</p>,
    },
    {
      id: 'category',
      accessorKey: 'category',
      header: 'Category',
      cell: ({ row }) => (
        <div>
          <p className="text-foreground capitalize">{row.original.category}</p>
          <p className="text-xs text-text-secondary">{row.original.area ?? 'no area'}</p>
        </div>
      ),
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => <span className={row.original.status === 'published' ? 'text-gold' : 'text-foreground'}>{row.original.status}</span>,
    },
    {
      id: 'verificationStatus',
      accessorKey: 'verificationStatus',
      header: 'Verification',
      cell: ({ row }) => {
        const b = row.original;
        return (
          <div>
            <span className={VERIFICATION_STATUS_COLORS[b.verificationStatus]}>{VERIFICATION_STATUS_LABELS[b.verificationStatus]}</span>
            <p className={`text-xs ${VERIFICATION_LEVEL_COLORS[b.verificationLevel]}`}>{VERIFICATION_LEVEL_LABELS[b.verificationLevel]}</p>
            {b.licenseStatus !== 'none' && <p className={`text-xs ${b.licenseStatus === 'verified' ? 'text-gold' : 'text-blue-600'}`}>{LICENSE_STATUS_LABELS[b.licenseStatus]}</p>}
          </div>
        );
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => {
        const b = row.original;
        return (
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setReviewingVerification(b)}>
              <ShieldCheck className="size-3.5" />
              {b.verificationStatus === 'pending' ? 'Review' : 'Verification'}
            </Button>
            {b.licenseStatus !== 'none' && (
              <Button variant="outline" size="sm" onClick={() => setReviewingLicense(b)}>
                <ShieldCheck className="size-3.5" />
                License
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setReviewingCompliance(b)}>
              <ShieldCheck className="size-3.5" />
              Compliance
            </Button>
            <Button variant="outline" size="sm" disabled={setPublished.isPending} onClick={() => setPublished.mutate({ ids: [b.id], published: b.status !== 'published' })}>
              {b.status === 'published' ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
              {b.status === 'published' ? 'Unpublish' : 'Publish'}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setEditing(b)}>
              <Pencil className="size-3.5" />
              Edit
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                if (confirm(`Delete business "${b.name}"? This cannot be undone.`)) {
                  deleteBusiness.mutate({ id: b.id });
                }
              }}
            >
              <Trash2 className="size-3.5" />
              Delete
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Businesses</h1>
      <p className="mt-1 text-sm text-text-secondary">
        {data ? `${data.total} total` : 'Loading...'} — draft listings aren&apos;t shown on the public directory.
      </p>

      <div className="relative mt-6 max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-secondary" />
        <Input
          type="search"
          placeholder="Search name or area..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="h-10 rounded-lg bg-card pl-9 text-sm"
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label htmlFor="biz-status-filter" className="text-sm text-text-secondary">Show</label>
        <select id="biz-status-filter" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value as typeof statusFilter); setPage(1); setSelected(new Set()); }} className="h-10 rounded-lg border border-border bg-card px-3 text-sm">
          <option value="all">All businesses</option>
          <option value="pending">Awaiting review</option>
          <option value="draft">Drafts (not public)</option>
          <option value="published">Published</option>
        </select>
        {selected.size > 0 && (
          <>
            <span className="text-sm text-text-secondary">{selected.size} selected</span>
            <Button size="sm" disabled={setPublished.isPending} onClick={() => setPublished.mutate({ ids: [...selected], published: true })}>Publish selected</Button>
            <Button size="sm" variant="outline" disabled={setPublished.isPending} onClick={() => setPublished.mutate({ ids: [...selected], published: false })}>Unpublish selected</Button>
          </>
        )}
      </div>

      <AdminDataTable columns={columns} data={data?.items ?? []} loading={isLoading} emptyMessage="No businesses match." emptyIcon={Building2} exportFilename="businesses" />

      {data && data.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            Previous
          </Button>
          <span className="text-sm text-text-secondary">
            Page {data.page} of {data.totalPages}
          </span>
          <Button
            variant="outline"
            disabled={page >= data.totalPages}
            onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
          >
            Next
          </Button>
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        {editing && (
          <DialogContent className="max-h-[85vh] w-[92vw] max-w-lg overflow-y-auto rounded-xl bg-card p-6">
            <DialogTitle>Edit {editing.name}</DialogTitle>
            <form
              className="mt-4 flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                updateBusiness.mutate({
                  id: editing.id,
                  name: editing.name,
                  category: editing.category,
                  description: editing.description,
                  phone: editing.phone,
                  whatsapp: editing.whatsapp,
                  email: editing.email,
                  website: editing.website,
                  area: editing.area,
                  address: editing.address,
                  emirate: editing.emirate,
                  isFeatured: editing.isFeatured,
                  status: editing.status,
                  businessHours: editing.businessHours,
                });
              }}
            >
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-name">Name</Label>
                <Input
                  id="edit-name"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label>Category</Label>
                  <Select
                    value={editing.category}
                    onValueChange={(v) => v && setEditing({ ...editing, category: v as Business['category'] })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {BUSINESS_CATEGORY_VALUES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Status</Label>
                  <Select
                    value={editing.status}
                    onValueChange={(v) => v && setEditing({ ...editing, status: v as Business['status'] })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_VALUES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-phone">Phone</Label>
                  <Input
                    id="edit-phone"
                    value={editing.phone ?? ''}
                    onChange={(e) => setEditing({ ...editing, phone: e.target.value || null })}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-email">Email</Label>
                  <Input
                    id="edit-email"
                    value={editing.email ?? ''}
                    onChange={(e) => setEditing({ ...editing, email: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-area">Area</Label>
                  <Input
                    id="edit-area"
                    value={editing.area ?? ''}
                    onChange={(e) => setEditing({ ...editing, area: e.target.value || null })}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-website">Website</Label>
                  <Input
                    id="edit-website"
                    value={editing.website ?? ''}
                    onChange={(e) => setEditing({ ...editing, website: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-hours">Business hours</Label>
                <Input
                  id="edit-hours"
                  value={editing.businessHours ?? ''}
                  onChange={(e) => setEditing({ ...editing, businessHours: e.target.value || null })}
                  placeholder="e.g. Mon-Sat 9am-9pm, Fri 2pm-9pm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  value={editing.description ?? ''}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value || null })}
                  rows={3}
                />
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="edit-featured"
                  checked={editing.isFeatured}
                  onCheckedChange={(c) => setEditing({ ...editing, isFeatured: c === true })}
                />
                <Label htmlFor="edit-featured" className="font-normal">
                  Featured
                </Label>
              </div>

              {updateBusiness.error && <p className="text-sm text-error">{updateBusiness.error.message}</p>}

              <Button type="submit" disabled={updateBusiness.isPending} className="bg-gold text-foreground hover:bg-gold/85">
                {updateBusiness.isPending ? 'Saving...' : 'Save changes'}
              </Button>
            </form>
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={!!reviewingLicense} onOpenChange={(open) => !open && setReviewingLicense(null)}>
        {reviewingLicense && (
          <DialogContent className="max-h-[85vh] w-[92vw] max-w-lg overflow-y-auto rounded-xl bg-card p-6">
            <DialogTitle>{reviewingLicense.name} — license review</DialogTitle>
            <LicenseReviewPanel businessId={reviewingLicense.id} />
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={!!reviewingVerification} onOpenChange={(open) => !open && setReviewingVerification(null)}>
        {reviewingVerification && (
          <DialogContent className="w-[92vw] max-w-md rounded-xl bg-card p-6">
            <DialogTitle>{reviewingVerification.name} — verification</DialogTitle>
            <VerificationReviewPanel business={reviewingVerification} onDone={() => setReviewingVerification(null)} />
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={!!reviewingCompliance} onOpenChange={(open) => !open && setReviewingCompliance(null)}>
        {reviewingCompliance && (
          <DialogContent className="w-[92vw] max-w-md rounded-xl bg-card p-6">
            <DialogTitle>{reviewingCompliance.name} — compliance</DialogTitle>
            <div className="mt-4">
              <BusinessComplianceDetail businessId={reviewingCompliance.id} />
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

function BusinessComplianceDetail({ businessId }: { businessId: string }) {
  const { data, isLoading } = trpc.admin.getBusinessCompliance.useQuery({ businessId });
  if (isLoading) return <Skeleton className="h-20 rounded-lg" />;
  return <ComplianceCheckList checks={data ?? []} />;
}

// Registration Phase 4.2 task 3 — the "approve/reject buttons + notes
// modal" for the new Verification column. Notes apply to either
// decision (task 2's own `notes` field isn't reject-only), not just
// rejection — an approval can carry a note too ("verified via trade
// license CN-1234567"), even though the rejection case is the one where
// the business owner actually sees it (business.getVerificationStatus
// only surfaces notes to the owner at all, and only really matters when
// something went wrong).
function VerificationReviewPanel({ business, onDone }: { business: Business; onDone: () => void }) {
  const utils = trpc.useUtils();
  const [notes, setNotes] = useState(business.verificationNotes ?? '');
  const verifyBusiness = trpc.admin.verifyBusiness.useMutation({
    onSuccess: () => {
      utils.businesses.adminList.invalidate();
      onDone();
    },
  });
  // Business Directory Phase 8.1 — the tier-moving action distinct from
  // approve/reject above (see admin.setAddressVerification's own
  // comment for why it's a separate mutation). Deliberately does NOT
  // call onDone() — an admin marking the address after a site visit
  // usually wants to keep the dialog open to see the tier update land.
  const setAddressVerification = trpc.admin.setAddressVerification.useMutation({
    onSuccess: () => utils.businesses.adminList.invalidate(),
  });
  // Admin Panel V2 Phase 1A — distinct from verifyBusiness above: this
  // takes an already-verified business down (or restores it), not a
  // pending-request approve/reject. Closes the dialog either way, same
  // as verifyBusiness (an admin acting on this expects to see the
  // status change land).
  const setSuspension = trpc.admin.setBusinessSuspension.useMutation({
    onSuccess: () => {
      utils.businesses.adminList.invalidate();
      onDone();
    },
  });

  return (
    <div className="mt-4 flex flex-col gap-4">
      <p className="text-sm text-text-secondary">
        Current status:{' '}
        <span className={VERIFICATION_STATUS_COLORS[business.verificationStatus]}>
          {VERIFICATION_STATUS_LABELS[business.verificationStatus]}
        </span>
      </p>
      <p className="text-sm text-text-secondary">
        Trust tier:{' '}
        <span className={VERIFICATION_LEVEL_COLORS[business.verificationLevel]}>
          {VERIFICATION_LEVEL_LABELS[business.verificationLevel]}
        </span>
        {business.verificationCheckedAt && (
          <span className="text-xs text-text-secondary"> (checked {new Date(business.verificationCheckedAt).toLocaleDateString()})</span>
        )}
      </p>
      <p className="text-xs text-text-secondary">
        Basic requires the owner&apos;s email + phone verified. Advanced also requires an approved license (see &quot;Review
        license&quot;). Premium also requires the address below to be verified.
      </p>
      <div className="flex items-center justify-between rounded-lg border border-border p-3">
        <div className="text-sm">
          <p className="font-medium text-foreground">Business address</p>
          <p className="text-text-secondary">
            {business.addressVerifiedAt
              ? `Verified ${new Date(business.addressVerifiedAt).toLocaleDateString()} (site visit / ID check)`
              : 'Not yet verified'}
          </p>
        </div>
        {business.addressVerifiedAt ? (
          <Button
            variant="outline"
            size="sm"
            disabled={setAddressVerification.isPending}
            onClick={() => setAddressVerification.mutate({ businessId: business.id, verified: false })}
          >
            Clear
          </Button>
        ) : (
          <Button
            size="sm"
            className="bg-gold text-foreground hover:bg-gold/85"
            disabled={setAddressVerification.isPending}
            onClick={() => setAddressVerification.mutate({ businessId: business.id, verified: true })}
          >
            Mark verified
          </Button>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="verification-notes">Notes (shown to the business owner)</Label>
        <Textarea id="verification-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} maxLength={2000} />
      </div>
      {verifyBusiness.error && <p className="text-sm text-error">{verifyBusiness.error.message}</p>}
      {setSuspension.error && <p className="text-sm text-error">{setSuspension.error.message}</p>}
      <div className="flex flex-wrap gap-2">
        {business.verificationStatus === 'verified' && (
          <Button
            variant="destructive"
            disabled={setSuspension.isPending}
            onClick={() => setSuspension.mutate({ businessId: business.id, suspended: true, notes: notes.trim() || undefined })}
          >
            Suspend
          </Button>
        )}
        {business.verificationStatus === 'suspended' && (
          <Button
            disabled={setSuspension.isPending}
            className="bg-gold text-foreground hover:bg-gold/85"
            onClick={() => setSuspension.mutate({ businessId: business.id, suspended: false, notes: notes.trim() || undefined })}
          >
            Reactivate
          </Button>
        )}
        {(business.verificationStatus === 'pending' || business.verificationStatus === 'unverified' || business.verificationStatus === 'rejected') && (
          <>
            <Button
              variant="destructive"
              disabled={verifyBusiness.isPending}
              onClick={() => verifyBusiness.mutate({ businessId: business.id, approved: false, notes: notes.trim() || undefined })}
            >
              Reject
            </Button>
            <Button
              disabled={verifyBusiness.isPending}
              className="bg-gold text-foreground hover:bg-gold/85"
              onClick={() => verifyBusiness.mutate({ businessId: business.id, approved: true, notes: notes.trim() || undefined })}
            >
              Approve
            </Button>
          </>
        )}
      </div>

      <div className="border-t border-border pt-4">
        <AttributeBadgeManager businessId={business.id} />
      </div>
    </div>
  );
}

const ATTRIBUTE_BADGE_LABELS: Record<(typeof BUSINESS_ATTRIBUTE_BADGE_VALUES)[number], string> = {
  woman_owned: 'Woman-Owned',
  minority_owned: 'Minority-Owned',
  eco_friendly: 'Eco-Friendly',
  award_winner: 'Award Winner',
};

// FEATURE: Verification System + Digital Badges — reuses the existing
// per-business verification dialog (found via the existing search +
// paginated table above) rather than a new unpaginated page listing
// every business at once, which doesn't scale and isn't how any other
// admin business action in this file works.
function AttributeBadgeManager({ businessId }: { businessId: string }) {
  const utils = trpc.useUtils();
  const { data: current, isLoading } = trpc.adminBusinessBadges.getBusinessBadges.useQuery({ businessId });
  const assign = trpc.adminBusinessBadges.assignBadge.useMutation({ onSuccess: () => utils.adminBusinessBadges.getBusinessBadges.invalidate({ businessId }) });
  const remove = trpc.adminBusinessBadges.removeBadge.useMutation({ onSuccess: () => utils.adminBusinessBadges.getBusinessBadges.invalidate({ businessId }) });

  const currentTypes = new Set(current?.map((b) => b.badgeType) ?? []);
  const available = BUSINESS_ATTRIBUTE_BADGE_VALUES.filter((t) => !currentTypes.has(t));

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium text-foreground">Attribute badges</p>
      {isLoading ? (
        <Skeleton className="h-8 rounded-lg" />
      ) : (
        <div className="flex flex-wrap gap-2">
          {current && current.length > 0 ? (
            current.map((b) => (
              <span key={b.badgeType} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-foreground">
                {ATTRIBUTE_BADGE_LABELS[b.badgeType]}
                <button type="button" onClick={() => remove.mutate({ businessId, badgeType: b.badgeType })} disabled={remove.isPending} className="text-text-secondary hover:text-error">
                  &times;
                </button>
              </span>
            ))
          ) : (
            <p className="text-xs text-text-secondary">None assigned.</p>
          )}
        </div>
      )}
      {available.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-2">
          {available.map((type) => (
            <Button key={type} variant="outline" size="sm" disabled={assign.isPending} onClick={() => assign.mutate({ businessId, badgeType: type })}>
              + {ATTRIBUTE_BADGE_LABELS[type]}
            </Button>
          ))}
        </div>
      )}
      {(assign.error || remove.error) && <p className="text-sm text-error">{(assign.error ?? remove.error)?.message}</p>}
    </div>
  );
}

// Registration Phase 3.1 task 4 — "extracted data review" (the raw OCR
// read off each uploaded document) plus the "approve/reject workflow"
// (a boolean flip on the structured `licenses` row it was confirmed
// into, same as this file's own status field elsewhere — see
// businesses.ts's adminVerifyLicense comment).
function LicenseReviewPanel({ businessId }: { businessId: string }) {
  const utils = trpc.useUtils();
  const documents = trpc.businesses.adminGetDocuments.useQuery({ businessId });
  const licenseRows = trpc.businesses.adminGetLicenses.useQuery({ businessId });
  const verifyLicense = trpc.businesses.adminVerifyLicense.useMutation({
    onSuccess: () => {
      utils.businesses.adminGetLicenses.invalidate({ businessId });
      utils.businesses.adminList.invalidate();
      utils.profile.getVerifications.invalidate({ businessId });
    },
  });

  return (
    <div className="mt-4 flex flex-col gap-6">
      <div>
        <h3 className="text-sm font-semibold text-foreground">License records</h3>
        {licenseRows.isLoading ? (
          <Skeleton className="mt-2 h-10 rounded-lg" />
        ) : !licenseRows.data || licenseRows.data.length === 0 ? (
          <p className="mt-2 text-sm text-text-secondary">No license details submitted yet.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {licenseRows.data.map((license) => (
              <li key={license.id} className="flex flex-col gap-2 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm">
                  <p className="font-medium text-foreground">{license.licenseNumber}</p>
                  <p className="text-text-secondary">
                    {license.issuer ?? 'Issuer not provided'}
                    {license.expiryDate ? ` · Expires ${new Date(license.expiryDate).toLocaleDateString()}` : ''}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  {license.isVerified ? (
                    <Button variant="outline" size="sm" disabled={verifyLicense.isPending} onClick={() => verifyLicense.mutate({ licenseId: license.id, isVerified: false })}>
                      Reject
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      disabled={verifyLicense.isPending}
                      className="bg-gold text-foreground hover:bg-gold/85"
                      onClick={() => verifyLicense.mutate({ licenseId: license.id, isVerified: true })}
                    >
                      Approve
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h3 className="text-sm font-semibold text-foreground">Uploaded documents</h3>
        {documents.isLoading ? (
          <Skeleton className="mt-2 h-24 rounded-lg" />
        ) : !documents.data || documents.data.length === 0 ? (
          <p className="mt-2 text-sm text-text-secondary">No documents uploaded yet.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-3">
            {documents.data.map((doc) => (
              <li key={doc.id} className="flex flex-col gap-2 rounded-lg border border-border p-3 sm:flex-row">
                {/* eslint-disable-next-line @next/next/no-img-element -- local-storage upload, no configured image domain to optimize against */}
                <img src={doc.fileUrl} alt={`${doc.documentType} upload`} className="h-24 w-24 shrink-0 rounded object-cover" />
                <div className="min-w-0 text-xs text-text-secondary">
                  <p className="font-medium text-foreground">
                    {doc.documentType} · {new Date(doc.uploadDate).toLocaleDateString()}
                  </p>
                  <p className="mt-1 break-words">OCR read: {JSON.stringify(doc.ocrExtractedData)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
