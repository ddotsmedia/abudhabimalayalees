'use client';

import { useEffect, useState } from 'react';
import { escapeCsvCell } from '@/lib/csv';
import { formatMemberNo } from '@/lib/member-number';
import { Search, Trash2, ClipboardList, Download } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const STATUS_VALUES = ['pending', 'contacted', 'completed'] as const;
const STATUS_LABELS: Record<string, string> = { pending: 'Pending', contacted: 'Contacted', completed: 'Completed' };

const CSV_COLUMNS = [
  'memberNo',
  'fullName',
  'whatsappNumber',
  'uaeLocation',
  'keralaLocation',
  'profession',
  'status',
  'submittedAt',
] as const;
const CSV_HEADERS = ['Membership Number', 'Full Name', 'WhatsApp Number', 'UAE Location', 'Kerala Location', 'Profession', 'Status', 'Submitted At'];

export function AdminAdmGroupRegistrationsManager() {
  const utils = trpc.useUtils();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<(typeof STATUS_VALUES)[number] | 'all'>('all');
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  const { data, isLoading } = trpc.admGroupRegistrations.adminList.useQuery({
    page,
    search: search || undefined,
    status: status === 'all' ? undefined : status,
  });

  const updateStatus = trpc.admGroupRegistrations.adminUpdateStatus.useMutation({
    onSuccess: () => utils.admGroupRegistrations.adminList.invalidate(),
  });
  const deleteRegistration = trpc.admGroupRegistrations.adminDelete.useMutation({
    onSuccess: () => utils.admGroupRegistrations.adminList.invalidate(),
  });

  const exportCsv = async () => {
    setExporting(true);
    try {
      const all = await utils.admGroupRegistrations.adminListAll.fetch();
      const rows = all.map((row) =>
        CSV_COLUMNS.map((col) => {
          const value = col === 'memberNo' ? formatMemberNo(row.memberNo) : row[col as keyof typeof row];
          return escapeCsvCell(value instanceof Date ? value.toISOString() : value);
        }).join(',')
      );
      const csv = [CSV_HEADERS.join(','), ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `adm-group-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Group Members</h1>
          <p className="mt-1 text-sm text-text-secondary">{data ? `${data.total} total` : 'Loading...'}</p>
        </div>
        <Button variant="outline" onClick={exportCsv} disabled={exporting}>
          <Download className="size-3.5" />
          {exporting ? 'Exporting...' : 'Export CSV'}
        </Button>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-secondary" />
          <Input
            type="search"
            placeholder="Search name, WhatsApp or ADM number..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="h-10 rounded-lg bg-card pl-9 text-sm"
          />
        </div>
        <Select
          value={status}
          onValueChange={(v) => {
            setStatus((v as typeof status) || 'all');
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Filter by status" className="w-full sm:w-48">
            <SelectValue>{(v: string) => (v === 'all' ? 'All statuses' : STATUS_LABELS[v as (typeof STATUS_VALUES)[number]])}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {STATUS_VALUES.map((s) => (
              <SelectItem key={s} value={s}>
                {STATUS_LABELS[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="mt-6 flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-3 text-center">
          <ClipboardList className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No registrations match.</p>
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-2">
          {data.items.map((r) => (
            <div
              key={r.id}
              className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">{formatMemberNo(r.memberNo)} · {r.fullName}</p>
                <p className="truncate text-sm text-text-secondary">
                  {r.profession} · {r.whatsappNumber}
                </p>
                <p className="truncate text-xs text-text-secondary">
                  UAE: {r.uaeLocation} · Kerala: {r.keralaLocation}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Select
                  value={r.status}
                  onValueChange={(v) => v && updateStatus.mutate({ id: r.id, status: v as (typeof STATUS_VALUES)[number] })}
                >
                  <SelectTrigger aria-label={`Status of ${r.fullName}`} className="h-8 w-36">
                    <SelectValue>{(v: string) => STATUS_LABELS[v as (typeof STATUS_VALUES)[number]]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_VALUES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {STATUS_LABELS[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    if (confirm(`Delete registration for "${r.fullName}"? This cannot be undone.`)) {
                      deleteRegistration.mutate({ id: r.id });
                    }
                  }}
                >
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            Previous
          </Button>
          <span className="text-sm text-text-secondary">
            Page {data.page} of {data.totalPages}
          </span>
          <Button variant="outline" disabled={page >= data.totalPages} onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
