'use client';

import { type ColumnDef, flexRender, getCoreRowModel, getFilteredRowModel, getSortedRowModel, useReactTable, type SortingState } from '@tanstack/react-table';
import { escapeCsvCell } from '@/lib/csv';
import { useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Download, Search } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

// Admin Panel Upgrade V2 — shared sortable table shell for the admin
// managers (Members/Businesses/Jobs). Deliberately NOT global
// filtering/pagination — every manager already does search+pagination
// server-side (`adminList.useQuery({ page, search })`, real DB-backed,
// scales past what a client-side table could hold in memory); this
// component only owns column layout + per-page sort, same division of
// labor as before, just rendered as a real <table> instead of stacked
// divs.
//
// Visual refresh — adds an optional quick-filter over the rows already
// on screen, a row count, and CSV export of the rows currently shown.
// These work on the loaded page only; server-side search remains the
// source of truth. All new props are optional, so existing callers are
// unchanged.
export function AdminDataTable<TData>({
  columns,
  data,
  loading,
  emptyMessage,
  emptyIcon: EmptyIcon,
  exportFilename,
}: {
  columns: ColumnDef<TData, unknown>[];
  data: TData[];
  loading: boolean;
  emptyMessage: string;
  emptyIcon: React.ElementType;
  exportFilename?: string;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  if (loading) {
    return (
      <div className="mt-6 flex flex-col gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-16 rounded-lg" />
        ))}
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="mt-16 flex flex-col items-center gap-3 text-center">
        <EmptyIcon className="size-10 text-text-secondary" strokeWidth={1.5} />
        <p className="text-text-secondary">{emptyMessage}</p>
      </div>
    );
  }

  const exportCsv = () => {
    const visibleColumns = table.getVisibleLeafColumns().filter((c) => c.id !== 'actions');
    const esc = (v: unknown) => escapeCsvCell(v, { quoteAll: true });
    const header = visibleColumns.map((c) => esc(c.id)).join(',');
    const body = table
      .getFilteredRowModel()
      .rows.map((row) => visibleColumns.map((c) => esc(row.getValue(c.id))).join(','));
    const blob = new Blob([[header, ...body].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exportFilename ?? 'admin-export'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredCount = table.getFilteredRowModel().rows.length;

  return (
    <div className="mt-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-text-secondary" />
          <input
            type="search"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Filter loaded rows…"
            aria-label="Filter loaded rows"
            className="h-9 w-full rounded-lg border border-input bg-background pr-3 pl-8 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          />
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-text-secondary">
            {filteredCount} of {data.length} shown
          </span>
          {exportFilename && (
            <button
              type="button"
              onClick={exportCsv}
              disabled={filteredCount === 0}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50"
            >
              <Download className="size-4" strokeWidth={1.75} />
              Export CSV
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b border-border">
                {headerGroup.headers.map((header) => {
                  const sortable = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();
                  return (
                    <th key={header.id} className="px-4 py-3 text-left font-medium whitespace-nowrap text-text-secondary">
                      {header.isPlaceholder ? null : sortable ? (
                        <button type="button" onClick={header.column.getToggleSortingHandler()} className="flex min-h-11 items-center gap-1 hover:text-foreground">
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {sorted === 'asc' ? <ArrowUp className="size-3.5" /> : sorted === 'desc' ? <ArrowDown className="size-3.5" /> : <ArrowUpDown className="size-3.5 opacity-40" />}
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={table.getVisibleLeafColumns().length} className="px-4 py-10 text-center text-text-secondary">
                  No rows match “{globalFilter}”.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="border-b border-border transition-colors last:border-b-0 hover:bg-muted/40">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3 align-top">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
