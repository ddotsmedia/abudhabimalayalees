'use client';

import { useEffect } from 'react';
import { trpc } from '@/lib/trpc/client';
import { useAdminLiveStore } from '@/lib/stores/admin-live-store';

// Live Analytics (SSE) — the one place that opens the real EventSource
// connection to /api/admin/live. On each server tick, invalidates the
// real tRPC queries the dashboard/analytics charts already read —
// react-query then refetches against the live DB and every mounted
// chart updates, no per-mutation event wiring needed. Auto-reconnects
// via the browser's own native EventSource retry behavior (no manual
// backoff logic needed) — connected/disconnected is reflected in
// useAdminLiveStore so any component (currently just the dashboard's
// "Live" badge) can show real connection status without opening a
// second stream.
export function useAdminLive() {
  const utils = trpc.useUtils();
  const setConnected = useAdminLiveStore((s) => s.setConnected);

  useEffect(() => {
    const source = new EventSource('/api/admin/live');

    source.addEventListener('connected', () => setConnected(true));
    source.addEventListener('tick', () => {
      setConnected(true);
      utils.adminAnalytics.getUserGrowth.invalidate();
      utils.adminAnalytics.getBusinessRegistrations.invalidate();
      utils.adminAnalytics.getJobPostings.invalidate();
      utils.adminAnalytics.getEngagementSummary.invalidate();
      utils.adminAnalytics.getMarketplaceVolume.invalidate();
      utils.admin.dashboardCounts.invalidate();
    });
    source.onerror = () => setConnected(false);

    return () => {
      source.close();
      setConnected(false);
    };
  }, [utils, setConnected]);
}
