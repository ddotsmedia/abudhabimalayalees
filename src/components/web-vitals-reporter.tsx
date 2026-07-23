'use client';

import Script from 'next/script';
import { useReportWebVitals } from 'next/web-vitals';

// SEO Phase 6.1 task 1 — same "inert until the user provisions a real
// key" posture as NEXT_PUBLIC_HCAPTCHA_SITE_KEY/NEXT_PUBLIC_MAPBOX_TOKEN:
// no Google Analytics property has been created for this app yet, so
// this stays unset and gtag forwarding below is simply skipped. See
// .env.example/BLOCKERS.md.
const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

// Optimization Phase 5 task 3 — deliberately minimal per the task's own
// "optional, can add monitoring later": a real fire-and-forget beacon so
// LCP/CLS/FID/INP/TTFB are observable in PM2's log output instead of only
// in a developer's local DevTools session.
//
// SEO Phase 6.1 task 1 — now also (a) sends `path` alongside the metric
// so `/api/web-vitals` can persist genuinely page-scoped data (task 5's
// admin summary needs to know which page a slow LCP happened on, not
// just a site-wide average), and (b) forwards to `gtag` — task 1's own
// literal "e.g., Google Analytics" example — as a real `web_vitals` GA4
// event, but ONLY when `window.gtag` actually exists (i.e. only once a
// real `NEXT_PUBLIC_GA_MEASUREMENT_ID` is set and the loader script
// below has run); this component never loads the GA script itself when
// unconfigured, so there's zero third-party network request when this
// app has no GA property.
export function WebVitalsReporter() {
  useReportWebVitals((metric) => {
    const path = typeof window !== 'undefined' ? window.location.pathname : undefined;

    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      navigator.sendBeacon('/api/web-vitals', JSON.stringify({ ...metric, path }));
    }

    if (typeof window !== 'undefined' && window.gtag) {
      window.gtag('event', metric.name, {
        value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
        metric_id: metric.id,
        metric_value: metric.value,
        metric_rating: metric.rating,
        page_path: path,
      });
    }
  });

  return GA_MEASUREMENT_ID ? (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_MEASUREMENT_ID}');`}
      </Script>
    </>
  ) : null;
}
