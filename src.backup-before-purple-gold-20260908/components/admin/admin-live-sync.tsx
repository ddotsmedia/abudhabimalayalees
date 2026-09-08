'use client';

import { useAdminLive } from '@/hooks/use-admin-live';

// Live Analytics (SSE) — headless; mounted once in the admin layout so
// the SSE connection (and the invalidations it triggers) stay active
// across every /admin/* page, not just the dashboard. Renders nothing.
export function AdminLiveSync() {
  useAdminLive();
  return null;
}
