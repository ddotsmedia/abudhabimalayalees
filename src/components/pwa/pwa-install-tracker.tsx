'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Download, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

// PWA & Rich Text Phase 3 — mounted once in the root layout, same
// "fire real client-side beacons, never a mock/simulated event"
// posture as `WebVitalsReporter` (Optimization Phase 5). Handles three
// real jobs in one small client component: (1) registers `public/sw.js`,
// (2) captures the real `beforeinstallprompt` event so this app can
// show its own "Install app" affordance (the browser's own default
// install UI is suppressed via `preventDefault()`, standard practice —
// without capturing it here, the event fires once and is gone), and
// (3) logs real `appinstalled`/prompt-outcome events to
// `/api/pwa/events` (same `sendBeacon` telemetry pattern as
// `/api/web-vitals`) for the admin install-stats page. Also tracks
// real offline->online round trips for the offline-usage admin page.
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

function logPwaEvent(body: Record<string, unknown>) {
  if (typeof navigator === 'undefined' || !navigator.sendBeacon) return;
  navigator.sendBeacon('/api/pwa/events', JSON.stringify(body));
}

export function PwaInstallTracker() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch((err) => console.error('[pwa] service worker registration failed:', err));
    }

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      logPwaEvent({ kind: 'install', eventType: 'beforeinstallprompt', path: window.location.pathname });
    };
    const onAppInstalled = () => {
      setDeferredPrompt(null);
      logPwaEvent({ kind: 'install', eventType: 'appinstalled', path: window.location.pathname });
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    // Offline/online round trip — `offlineStartedAt` lives only in this
    // closure (a fresh page load starts with no known offline start,
    // which is correct: we only care about a transition observed while
    // this tab was actually open).
    let offlineStartedAt: number | null = null;
    const onOffline = () => {
      offlineStartedAt = Date.now();
    };
    const onOnline = () => {
      if (offlineStartedAt === null) return;
      const offlineDurationMs = Date.now() - offlineStartedAt;
      offlineStartedAt = null;
      logPwaEvent({ kind: 'offline', path: window.location.pathname, offlineDurationMs, hadQueuedSubmission: false });
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  const onInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    logPwaEvent({ kind: 'install', eventType: 'prompt_result', outcome, path: window.location.pathname });
    setDeferredPrompt(null);
  };

  if (!deferredPrompt || dismissed || pathname?.startsWith('/admin')) return null;

  return (
    <div className="fixed inset-x-4 bottom-[calc(1rem+var(--bottom-bar))] z-50 flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3 shadow-lg sm:inset-x-auto sm:right-4 sm:max-w-sm">
      <div className="flex items-center gap-2.5">
        <Download className="size-5 shrink-0 text-gold" />
        <p className="text-sm text-foreground">Install Abudhabi Malayalees for quicker access and offline support.</p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Button size="sm" onClick={onInstallClick} className="bg-gold text-gold-foreground hover:bg-gold/85">
          Install
        </Button>
        <Button size="icon-sm" variant="ghost" aria-label="Dismiss" onClick={() => setDismissed(true)}>
          <X className="size-4" />
        </Button>
      </div>
    </div>
  );
}
