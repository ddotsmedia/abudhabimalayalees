'use client';

import { useEffect, useRef } from 'react';
import { listQueuedMutations, removeQueuedMutation } from '@/lib/offline-queue';

function logOfflineSessionBeacon() {
  if (typeof navigator === 'undefined' || !navigator.sendBeacon) return;
  navigator.sendBeacon('/api/pwa/events', JSON.stringify({ kind: 'offline', path: window.location.pathname, hadQueuedSubmission: true }));
}

// PWA & Rich Text Phase 3 — pairs with `queueMutation` (offline-queue.ts):
// mount this once per form that can queue, passing the SAME mutate
// function the form's own submit handler uses. Retries once on mount
// (in case something was queued in a previous browser session/tab)
// and again every time the browser fires a real `online` event. A
// retry that fails again (still offline, or now a real business-logic
// error) just stays queued for the next `online` event — no infinite
// retry loop within a single attempt, no exponential backoff needed at
// this app's real traffic scale.
export function useOfflineQueueRetry<T>(kind: string, retry: (payload: T) => Promise<unknown>) {
  // Kept current via its own effect (not assigned during render — this
  // codebase's `react-hooks/refs` rule rejects a ref write in the
  // render body) so the retry-on-`online` effect below can always call
  // the latest `retry` function without needing it in its own
  // dependency array (which would tear down/recreate the `online`
  // listener on every render of the owning form).
  const retryRef = useRef(retry);
  useEffect(() => {
    retryRef.current = retry;
  }, [retry]);

  useEffect(() => {
    let cancelled = false;
    const attempt = async () => {
      const items = await listQueuedMutations<T>(kind);
      for (const item of items) {
        if (cancelled) return;
        try {
          await retryRef.current(item.payload);
          await removeQueuedMutation(item.id);
          logOfflineSessionBeacon();
        } catch {
          // Still failing — leave it queued for the next `online` event.
        }
      }
    };
    attempt();
    window.addEventListener('online', attempt);
    return () => {
      cancelled = true;
      window.removeEventListener('online', attempt);
    };
  }, [kind]);
}
