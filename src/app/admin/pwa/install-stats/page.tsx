import type { Metadata } from 'next';
import { Download, Smartphone } from 'lucide-react';
import { getServerCaller } from '@/lib/trpc/server';

export const metadata: Metadata = { title: 'PWA Install Stats | Abu Dhabi Malayalees' };

// PWA & Rich Text Phase 3 admin stats — a genuine Server Component
// reading `pwa_install_events` directly (same posture as the SEO Audit
// page), fed only by real client-fired `beforeinstallprompt`/
// `appinstalled` events (`pwa-install-tracker.tsx` -> `/api/pwa/events`).
// Scoped modestly given this app's own consistently near-zero real
// production traffic (every prior phase's own verification has found
// this) — an honest "no data yet" empty state, not a fabricated sample
// chart.
const EVENT_LABELS: Record<string, string> = {
  beforeinstallprompt: 'Install banner shown',
  prompt_result: 'Install prompt answered',
  appinstalled: 'App installed',
};

export default async function PwaInstallStatsPage() {
  const caller = await getServerCaller();
  const { windowDays, byTypeAndOutcome, recent } = await caller.pwa.admin.getInstallStats();

  const totalInstalled = byTypeAndOutcome
    .filter((r) => r.eventType === 'appinstalled' || (r.eventType === 'prompt_result' && r.outcome === 'accepted'))
    .reduce((sum, r) => sum + r.count, 0);
  const totalPromptsShown = byTypeAndOutcome.filter((r) => r.eventType === 'beforeinstallprompt').reduce((sum, r) => sum + r.count, 0);
  const totalDismissed = byTypeAndOutcome.filter((r) => r.eventType === 'prompt_result' && r.outcome === 'dismissed').reduce((sum, r) => sum + r.count, 0);

  const hasData = byTypeAndOutcome.length > 0;

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-8">
      <div>
        <h1 className="font-heading text-2xl font-semibold text-foreground sm:text-3xl">PWA Install Stats</h1>
        <p className="text-sm text-text-secondary">Real install-prompt and install events from the last {windowDays} days.</p>
      </div>

      {!hasData ? (
        <p className="rounded-lg border border-border bg-card p-6 text-sm text-text-secondary">
          No install events recorded yet. This fills in automatically once a visitor sees the install banner or installs the app.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
              <Smartphone className="size-6 text-gold" />
              <div>
                <p className="text-2xl font-semibold text-foreground">{totalPromptsShown}</p>
                <p className="text-xs text-text-secondary">Install banners shown</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
              <Download className="size-6 text-gold" />
              <div>
                <p className="text-2xl font-semibold text-foreground">{totalInstalled}</p>
                <p className="text-xs text-text-secondary">Installs</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
              <p className="text-2xl font-semibold text-foreground">{totalDismissed}</p>
              <p className="text-xs text-text-secondary">Prompts dismissed</p>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card">
            <h2 className="border-b border-border p-4 text-sm font-medium text-foreground">Recent events</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-text-secondary">
                  <th className="p-3">Event</th>
                  <th className="p-3">Outcome</th>
                  <th className="p-3">Page</th>
                  <th className="p-3">When</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((row) => (
                  <tr key={row.id} className="border-b border-border last:border-0">
                    <td className="p-3 text-foreground">{EVENT_LABELS[row.eventType] ?? row.eventType}</td>
                    <td className="p-3 text-text-secondary">{row.outcome ?? '—'}</td>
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
