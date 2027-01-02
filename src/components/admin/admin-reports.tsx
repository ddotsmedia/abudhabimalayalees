'use client';

import { useState } from 'react';
import { FileDown, FileText, Table2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const REPORT_TYPES = [
  { value: 'members', label: 'Members' },
  { value: 'businesses', label: 'Businesses' },
  { value: 'jobs', label: 'Job Postings' },
  { value: 'transactions', label: 'Marketplace Transactions' },
] as const;

type ReportType = (typeof REPORT_TYPES)[number]['value'];
type Format = 'csv' | 'pdf' | 'excel';

function triggerDownload(file: { filename: string; mimeType: string; content: string; encoding: 'utf8' | 'base64' }) {
  const blob =
    file.encoding === 'base64'
      ? new Blob([Uint8Array.from(atob(file.content), (c) => c.charCodeAt(0))], { type: file.mimeType })
      : new Blob([file.content], { type: file.mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Admin Panel Upgrade — report builder with a live on-screen preview
// (capped at 500 rows server-side, see admin-reports.ts) plus CSV/PDF/
// Excel export of the *full* filtered result set. "Scheduled emails"
// (daily/weekly report delivery) is explicitly out of scope — see
// admin-newsletter.ts's own comment on why send-later/recurring jobs
// weren't built in this pass.
export function AdminReports() {
  const [reportType, setReportType] = useState<ReportType>('members');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const { data, isLoading } = trpc.adminReports.preview.useQuery({ reportType, dateFrom: dateFrom || undefined, dateTo: dateTo || undefined });
  const exportReport = trpc.adminReports.export.useMutation();

  const onExport = (format: Format) => {
    exportReport.mutate(
      { reportType, dateFrom: dateFrom || undefined, dateTo: dateTo || undefined, format },
      { onSuccess: (file) => triggerDownload(file) }
    );
  };

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Reports</h1>
      <p className="mt-1 text-sm text-text-secondary">Generate and export reports across the community.</p>

      <div className="mt-6 flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label className="mb-1 block text-xs font-medium text-text-secondary">Report</label>
          <Select value={reportType} onValueChange={(v) => setReportType(v as ReportType)}>
            <SelectTrigger aria-label="Report" className="h-10 w-full rounded-lg bg-background">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {REPORT_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-text-secondary">From</label>
          <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="h-10" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-text-secondary">To</label>
          <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="h-10" />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => onExport('csv')} disabled={exportReport.isPending}>
            <FileDown className="size-3.5" />
            CSV
          </Button>
          <Button variant="outline" onClick={() => onExport('excel')} disabled={exportReport.isPending}>
            <Table2 className="size-3.5" />
            Excel
          </Button>
          <Button variant="outline" onClick={() => onExport('pdf')} disabled={exportReport.isPending}>
            <FileText className="size-3.5" />
            PDF
          </Button>
        </div>
      </div>

      {exportReport.error && <p className="mt-3 text-sm text-error">{exportReport.error.message}</p>}

      <div className="mt-6">
        {isLoading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10 rounded-lg" />
            ))}
          </div>
        ) : !data || data.rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-text-secondary">No rows match these filters.</p>
        ) : (
          <>
            <p className="mb-2 text-xs text-text-secondary">
              Showing {data.rows.length} of {data.total} row(s) {data.total > data.rows.length && '— export to get the full set'}
            </p>
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-card text-left text-xs text-text-secondary">
                    {data.columns.map((c) => (
                      <th key={c.key} className="px-3 py-2 font-medium whitespace-nowrap">
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((row, i) => (
                    <tr key={i} className="border-b border-border last:border-0">
                      {data.columns.map((c) => (
                        <td key={c.key} className="px-3 py-2 whitespace-nowrap">
                          {row[c.key]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
