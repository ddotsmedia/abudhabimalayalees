'use client';

import { useReportWebVitals } from 'next/web-vitals';

// Optimization Phase 5 task 3 — deliberately minimal per the task's own
// "optional, can add monitoring later": no new table, no dashboard, just
// a real fire-and-forget beacon so LCP/CLS/FID/INP/TTFB are actually
// observable in PM2's log output instead of only in a developer's local
// DevTools session.
export function WebVitalsReporter() {
  useReportWebVitals((metric) => {
    if (typeof navigator === 'undefined' || !navigator.sendBeacon) return;
    navigator.sendBeacon('/api/web-vitals', JSON.stringify(metric));
  });

  return null;
}
