'use client';

import { useState } from 'react';
import { ScrollText, Monitor, ChevronLeft, ChevronRight } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

function formatDate(d: Date | string) {
  return new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

// Admin Panel Upgrade — reads what the adminProcedure middleware writes
// automatically (see src/server/trpc/trpc.ts + src/lib/admin-audit.ts).
// Two sections, matching what's actually built: "Admin actions" (the
// real audit trail) and "Active sessions" (Better Auth's own `session`
// table). Failed logins / API rate-limit counters / IP blocking are NOT
// built — disclosed in PROMPTS.md, not silently missing.
export function AdminAuditLog() {
  const [tab, setTab] = useState<'log' | 'sessions'>('log');
  const [page, setPage] = useState(1);
  const [entityType, setEntityType] = useState<string | undefined>(undefined);
  const [action, setAction] = useState('');

  const { data, isLoading } = trpc.adminAudit.getLog.useQuery({ page, entityType, action: action || undefined });
  const { data: entityTypes } = trpc.adminAudit.getEntityTypes.useQuery();
  const { data: sessions, isLoading: loadingSessions } = trpc.adminAudit.getActiveSessions.useQuery(undefined, { enabled: tab === 'sessions' });

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">Audit Log</h1>
      <p className="mt-1 text-sm text-text-secondary">Every admin action, automatically recorded.</p>

      <div className="mt-6 flex gap-2 border-b border-border">
        {(['log', 'sessions'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`border-b-2 px-3 py-2 text-sm font-medium transition-colors ${tab === t ? 'border-gold text-gold' : 'border-transparent text-text-secondary hover:text-foreground'}`}
          >
            {t === 'log' ? 'Admin actions' : 'Active sessions'}
          </button>
        ))}
      </div>

      {tab === 'log' ? (
        <div className="mt-6 flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <Input
              placeholder="Filter by action (e.g. businesses.verify)"
              value={action}
              onChange={(e) => {
                setAction(e.target.value);
                setPage(1);
              }}
              className="h-10 sm:max-w-xs"
            />
            <Select
              value={entityType ?? 'all'}
              onValueChange={(v) => {
                setEntityType(!v || v === 'all' ? undefined : v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-10 w-full rounded-lg bg-card sm:w-56">
                <SelectValue placeholder="Any router" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any router</SelectItem>
                {entityTypes?.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <div className="flex flex-col gap-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-14 rounded-lg" />
              ))}
            </div>
          ) : !data || data.logs.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <ScrollText className="size-10 text-text-secondary" strokeWidth={1.5} />
              <p className="text-text-secondary">No admin actions match these filters.</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-card text-left text-xs text-text-secondary">
                      <th className="px-3 py-2 font-medium">When</th>
                      <th className="px-3 py-2 font-medium">Admin</th>
                      <th className="px-3 py-2 font-medium">Action</th>
                      <th className="px-3 py-2 font-medium">Entity</th>
                      <th className="px-3 py-2 font-medium">IP</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.logs.map((log) => (
                      <tr key={log.id} className="border-b border-border last:border-0">
                        <td className="px-3 py-2 whitespace-nowrap text-text-secondary">{formatDate(log.createdAt)}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{log.adminName ?? log.adminId}</td>
                        <td className="px-3 py-2 font-mono text-xs">{log.action}</td>
                        <td className="px-3 py-2 text-text-secondary">
                          {log.entityType}
                          {log.entityId && <span className="text-xs"> · {log.entityId.slice(0, 8)}</span>}
                        </td>
                        <td className="px-3 py-2 text-text-secondary">{log.ipAddress ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between">
                <p className="text-xs text-text-secondary">
                  Page {data.page} of {totalPages} · {data.total} total
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                    <ChevronLeft className="size-3.5" />
                  </Button>
                  <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                    <ChevronRight className="size-3.5" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      ) : loadingSessions ? (
        <div className="mt-6 flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-14 rounded-lg" />
          ))}
        </div>
      ) : !sessions || sessions.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-3 text-center">
          <Monitor className="size-10 text-text-secondary" strokeWidth={1.5} />
          <p className="text-text-secondary">No active sessions.</p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-card text-left text-xs text-text-secondary">
                <th className="px-3 py-2 font-medium">User</th>
                <th className="px-3 py-2 font-medium">Role</th>
                <th className="px-3 py-2 font-medium">Signed in</th>
                <th className="px-3 py-2 font-medium">Expires</th>
                <th className="px-3 py-2 font-medium">IP</th>
                <th className="px-3 py-2 font-medium">Device</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => (
                <tr key={s.id} className="border-b border-border last:border-0">
                  <td className="px-3 py-2">
                    {s.userName}
                    <span className="block text-xs text-text-secondary">{s.userEmail}</span>
                  </td>
                  <td className="px-3 py-2 text-text-secondary">{s.userRole}</td>
                  <td className="px-3 py-2 whitespace-nowrap text-text-secondary">{formatDate(s.createdAt)}</td>
                  <td className="px-3 py-2 whitespace-nowrap text-text-secondary">{formatDate(s.expiresAt)}</td>
                  <td className="px-3 py-2 text-text-secondary">{s.ipAddress ?? '—'}</td>
                  <td className="max-w-56 truncate px-3 py-2 text-xs text-text-secondary">{s.userAgent ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
