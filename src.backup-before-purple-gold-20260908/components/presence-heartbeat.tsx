'use client';

import { useEffect } from 'react';
import { authClient } from '@/lib/auth-client';
import { trpc } from '@/lib/trpc/client';

const HEARTBEAT_INTERVAL_MS = 30_000;

// Animations & Real-time Phase 1 — "online status" signal. Polling in
// reverse: instead of a server push, the client pings
// `presence.heartbeat` every ~30s while the tab is open AND visible.
// `visibilitychange`-aware (the interval below is cleared/reset so a
// backgrounded tab stops pinging) — a member who switches away doesn't
// keep reading as "online" for the full 2-minute window past the point
// they actually stopped looking, only past the point their tab was
// last in the foreground. Self-gated on session, same posture as
// NotificationBell/NotificationToastLayer right next to it. Renders
// nothing — this is a pure side-effect component.
export function PresenceHeartbeat() {
  const { data: session } = authClient.useSession();
  const heartbeat = trpc.presence.heartbeat.useMutation();

  useEffect(() => {
    if (!session) return;

    let intervalId: number | null = null;

    const ping = () => heartbeat.mutate();
    const start = () => {
      if (intervalId !== null) return;
      ping();
      intervalId = window.setInterval(ping, HEARTBEAT_INTERVAL_MS);
    };
    const stop = () => {
      if (intervalId === null) return;
      window.clearInterval(intervalId);
      intervalId = null;
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') start();
      else stop();
    };

    if (document.visibilityState === 'visible') start();
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on session presence only; heartbeat mutation identity is stable enough for this interval's lifetime
  }, [session]);

  return null;
}
