'use client';

import { useEffect, useState } from 'react';
import { Search, Pencil, Trash2, Users, UserRound, ShieldCheck } from 'lucide-react';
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
import { UAE_AREA_VALUES } from '@/server/db/schema/enums';
import { CAREER_LEVEL_LABELS, type CareerLevel } from '@/lib/career-level';
import { ComplianceCheckList } from '@/components/admin/compliance-check-list';
import { AdminDataTable } from '@/components/admin/admin-data-table';
import { ExportButtons } from '@/components/admin/export-buttons';

const MEMBERSHIP_TYPE_VALUES = ['general', 'life', 'honorary'] as const;
const MEMBERSHIP_STATUS_VALUES = ['active', 'inactive', 'pending'] as const;

type Member = {
  id: string;
  name: string;
  photo: string | null;
  photoAltText: string | null;
  careerLevel: CareerLevel | null;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  occupation: string | null;
  company: string | null;
  uaeArea: (typeof UAE_AREA_VALUES)[number] | null;
  keralaDistrict: string | null;
  membershipType: (typeof MEMBERSHIP_TYPE_VALUES)[number];
  membershipStatus: (typeof MEMBERSHIP_STATUS_VALUES)[number];
  bio: string | null;
  isPubliclyVisible: boolean;
  showOnDirectory: boolean;
  isFeatured: boolean;
};

export function AdminMembersManager() {
  const utils = trpc.useUtils();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Member | null>(null);
  const [reviewingCompliance, setReviewingCompliance] = useState<Member | null>(null);

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  const { data, isLoading } = trpc.members.adminList.useQuery({ page, search: search || undefined });

  const updateMember = trpc.members.adminUpdate.useMutation({
    onSuccess: () => {
      utils.members.adminList.invalidate();
      setEditing(null);
      toast.success('Member updated');
    },
    onError: (err) => toast.error(err.message),
  });
  const deleteMember = trpc.members.adminDelete.useMutation({
    onSuccess: () => {
      utils.members.adminList.invalidate();
      toast.success('Member deleted');
    },
    onError: (err) => toast.error(err.message),
  });

  // Admin Panel Upgrade V2 — column defs for the shared AdminDataTable.
  // Kept inline (not memoized) since `data`/`editing`/mutations are all
  // stable per-render references from tRPC/React hooks already; the
  // manager files elsewhere in this app don't memoize their JSX either.
  const columns: ColumnDef<Member, unknown>[] = [
    {
      id: 'name',
      accessorKey: 'name',
      header: 'Name',
      cell: ({ row }) => {
        const m = row.original;
        return (
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gold/10 text-gold">
              {m.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.photo} alt={m.photoAltText || m.name} className="size-full object-cover" />
              ) : (
                <UserRound className="size-4" strokeWidth={1.75} />
              )}
            </div>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-1.5 truncate font-medium text-foreground">
                {m.name}
                {m.careerLevel && (
                  <span className="rounded-full bg-gold px-1.5 py-0.5 text-[0.65rem] font-medium text-gold-foreground">{CAREER_LEVEL_LABELS[m.careerLevel]}</span>
                )}
              </p>
              <p className="truncate text-xs text-text-secondary">{m.email ?? 'no email'}</p>
            </div>
          </div>
        );
      },
    },
    {
      id: 'uaeArea',
      accessorKey: 'uaeArea',
      header: 'Area',
      cell: ({ row }) => <span className="text-foreground">{row.original.uaeArea ?? 'no area'}</span>,
    },
    {
      id: 'membershipStatus',
      accessorKey: 'membershipStatus',
      header: 'Status',
      cell: ({ row }) => (
        <div>
          <p className="text-foreground capitalize">{row.original.membershipStatus}</p>
          <p className="text-xs text-text-secondary capitalize">{row.original.membershipType}</p>
        </div>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => {
        const m = row.original;
        return (
          <div className="flex shrink-0 gap-2">
            <Button variant="outline" size="sm" onClick={() => setReviewingCompliance(m)}>
              <ShieldCheck className="size-3.5" />
              Compliance
            </Button>
            <Button variant="outline" size="sm" onClick={() => setEditing(m)}>
              <Pencil className="size-3.5" />
              Edit
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                if (confirm(`Delete member "${m.name}"? This cannot be undone.`)) {
                  deleteMember.mutate({ id: m.id });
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Website Accounts</h1>
          <p className="mt-1 text-sm text-text-secondary">
        {data ? `${data.total} total` : 'Loading...'} — self-registered via sign-up, edit or remove here.
      </p>
        </div>
        <ExportButtons list="website-accounts" />
      </div>

      <div className="relative mt-6 max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-secondary" />
        <Input
          type="search"
          placeholder="Search name or email..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="h-10 rounded-lg bg-card pl-9 text-sm"
        />
      </div>

      <AdminDataTable columns={columns} data={data?.items ?? []} loading={isLoading} emptyMessage="No members match." emptyIcon={Users} />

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
                updateMember.mutate({
                  id: editing.id,
                  name: editing.name,
                  email: editing.email,
                  phone: editing.phone,
                  whatsapp: editing.whatsapp,
                  occupation: editing.occupation,
                  company: editing.company,
                  uaeArea: editing.uaeArea,
                  keralaDistrict: editing.keralaDistrict,
                  membershipType: editing.membershipType,
                  membershipStatus: editing.membershipStatus,
                  bio: editing.bio,
                  isPubliclyVisible: editing.isPubliclyVisible,
                  showOnDirectory: editing.showOnDirectory,
                  isFeatured: editing.isFeatured,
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
                  <Label htmlFor="edit-email">Email</Label>
                  <Input
                    id="edit-email"
                    value={editing.email ?? ''}
                    onChange={(e) => setEditing({ ...editing, email: e.target.value || null })}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-phone">Phone</Label>
                  <Input
                    id="edit-phone"
                    value={editing.phone ?? ''}
                    onChange={(e) => setEditing({ ...editing, phone: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-occupation">Occupation</Label>
                  <Input
                    id="edit-occupation"
                    value={editing.occupation ?? ''}
                    onChange={(e) => setEditing({ ...editing, occupation: e.target.value || null })}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-company">Company</Label>
                  <Input
                    id="edit-company"
                    value={editing.company ?? ''}
                    onChange={(e) => setEditing({ ...editing, company: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label>UAE Area</Label>
                  <Select
                    value={editing.uaeArea ?? undefined}
                    onValueChange={(v) => setEditing({ ...editing, uaeArea: (v as Member['uaeArea']) ?? null })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="None" />
                    </SelectTrigger>
                    <SelectContent>
                      {UAE_AREA_VALUES.map((a) => (
                        <SelectItem key={a} value={a}>
                          {a}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Membership status</Label>
                  <Select
                    value={editing.membershipStatus}
                    onValueChange={(v) => v && setEditing({ ...editing, membershipStatus: v as Member['membershipStatus'] })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MEMBERSHIP_STATUS_VALUES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Membership type</Label>
                <Select
                  value={editing.membershipType}
                  onValueChange={(v) => v && setEditing({ ...editing, membershipType: v as Member['membershipType'] })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MEMBERSHIP_TYPE_VALUES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-bio">Bio</Label>
                <Textarea
                  id="edit-bio"
                  value={editing.bio ?? ''}
                  onChange={(e) => setEditing({ ...editing, bio: e.target.value || null })}
                  rows={3}
                />
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="edit-visible"
                    checked={editing.isPubliclyVisible}
                    onCheckedChange={(c) => setEditing({ ...editing, isPubliclyVisible: c === true })}
                  />
                  <Label htmlFor="edit-visible" className="font-normal">
                    Publicly visible
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="edit-directory"
                    checked={editing.showOnDirectory}
                    onCheckedChange={(c) => setEditing({ ...editing, showOnDirectory: c === true })}
                  />
                  <Label htmlFor="edit-directory" className="font-normal">
                    Show on directory
                  </Label>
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
              </div>

              {updateMember.error && <p className="text-sm text-error">{updateMember.error.message}</p>}

              <Button type="submit" disabled={updateMember.isPending} className="bg-gold text-gold-foreground hover:bg-gold/85">
                {updateMember.isPending ? 'Saving...' : 'Save changes'}
              </Button>
            </form>
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={!!reviewingCompliance} onOpenChange={(open) => !open && setReviewingCompliance(null)}>
        {reviewingCompliance && (
          <DialogContent className="w-[92vw] max-w-md rounded-xl bg-card p-6">
            <DialogTitle>{reviewingCompliance.name} — compliance</DialogTitle>
            <div className="mt-4">
              <MemberComplianceDetail memberId={reviewingCompliance.id} />
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

function MemberComplianceDetail({ memberId }: { memberId: string }) {
  const { data, isLoading } = trpc.admin.getMemberCompliance.useQuery({ memberId });
  if (isLoading) return <Skeleton className="h-20 rounded-lg" />;
  return <ComplianceCheckList checks={data ?? []} />;
}
