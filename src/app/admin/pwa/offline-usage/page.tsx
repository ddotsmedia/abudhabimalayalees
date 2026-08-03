import type { Metadata } from 'next';
import { WifiOff, Clock, Send } from 'lucide-react';
import { getServerCaller } from '@/lib/trpc/server';

export const metadata: Metadata = { title: 'PWA Offline Usage | Abu Dhabi Malayalees' };

function formatDuration(ms: number | null): string {
  if (ms === null) return '—';
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  return `${Math.round(seconds / 60)}m`;
}

// PWA & Rich Text Phase 3 admin stats — real `pwa_offline_sessions` rows,
// fed by `pwa-install-tracker.tsx`'s `offline`->`online` round-trip
// listener and the offline-draft-queue's own real retry-on-reconnect
// flow (`hadQueuedSubmission`). Same honest "no data yet" posture as
// the install-stats page — no fabricated sample chart.
export default async function PwaOfflineUsagePage() {
  const caller = await getServerCaller();
  const { windowDays, summary, recent } = await caller.pwa.admin.getOfflineStats();

  const hasData = summary.sessionCount > 0;

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-8">
      <div>
        <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">PWA Offline Usage</h1>
        <p className="text-sm text-text-secondary">Real offline sessions observed in the last {windowDays} days.</p>
      </div>

      {!hasData ? (
        <p className="rounded-lg border border-border bg-card p-6 text-sm text-text-secondary">
          No offline sessions recorded yet. This fills in automatically once a visitor loses connectivity while the site is open and later reconnects.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
              <WifiOff className="size-6 text-gold" />
              <div>
                <p className="text-2xl font-semibold text-foreground">{summary.sessionCount}</p>
                <p className="text-xs text-text-secondary">Offline sessions</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
              <Clock className="size-6 text-gold" />
              <div>
                <p className="text-2xl font-semibold text-foreground">{formatDuration(summary.avgDurationMs)}</p>
                <p className="text-xs text-text-secondary">Average duration</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
              <Send className="size-6 text-gold" />
              <div>
                <p className="text-2xl font-semibold text-foreground">{summary.queuedSubmissionCount}</p>
                <p className="text-xs text-text-secondary">With a queued submission</p>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card">
            <h2 className="border-b border-border p-4 text-sm font-medium text-foreground">Recent sessions</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-text-secondary">
                  <th className="p-3">Duration</th>
                  <th className="p-3">Queued submission</th>
                  <th className="p-3">Page</th>
                  <th className="p-3">When</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((row) => (
                  <tr key={row.id} className="border-b border-border last:border-0">
                    <td className="p-3 text-foreground">{formatDuration(row.offlineDurationMs)}</td>
                    <td className="p-3 text-text-secondary">{row.hadQueuedSubmission ? 'Yes' : 'No'}</td>
                    <td className="p-3 text-text-secondary">{row.path ?? '—'}</td>
                    <td className="p-3 text-text-secondary">{new Date(row.createdAt).toLocaleString('en-GB')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
