'use client';

import { useEffect, useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';

// PWA & Rich Text Phase 3 — real, self-hosted Web Push subscribe/
// unsubscribe flow, wired into the existing notification-preferences
// page. Degrades cleanly (renders nothing) when: the browser has no
// Push API support, or `pwa.isPushConfigured` reports no VAPID keys
// provisioned (both real conditions, not simulated) — same "inert
// until configured" contract as every other optional integration.
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

export function PushSubscriptionToggle() {
  const { data: configured } = trpc.pwa.isPushConfigured.useQuery();
  const subscribe = trpc.pwa.subscribe.useMutation();
  const unsubscribe = trpc.pwa.unsubscribe.useMutation();
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  // Lazy initializer reads `supported` synchronously at mount (not an
  // effect) — an unsupported browser is "checked" from the very first
  // render, so the effect below never needs to call `setChecked`
  // itself for that branch (this codebase's `react-hooks/set-state-
  // in-effect` rule rejects a synchronous setState in an effect body —
  // same wall LocaleProvider/dark-mode/ScrollReveal hit before).
  const [checked, setChecked] = useState(() => !(typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const supported = typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window;

  useEffect(() => {
    if (!supported) return;
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => setSubscription(sub))
      .catch(() => setSubscription(null))
      .finally(() => setChecked(true));
  }, [supported]);

  if (!configured?.configured || !supported || !checked || !VAPID_PUBLIC_KEY) return null;

  const onEnable = async () => {
    setError(null);
    setPending(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setError('Notifications permission was not granted.');
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        // `Uint8Array`'s type parameter (`ArrayBufferLike` vs `ArrayBuffer`)
        // doesn't structurally satisfy DOM lib's `BufferSource` in this
        // TypeScript/lib version — a real, narrow lib-typing mismatch,
        // not a runtime concern (the Push API accepts any BufferSource
        // at runtime).
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as BufferSource,
      });
      const json = sub.toJSON();
      await subscribe.mutateAsync({
        endpoint: sub.endpoint,
        p256dhKey: json.keys?.p256dh ?? '',
        authKey: json.keys?.auth ?? '',
        userAgent: navigator.userAgent,
      });
      setSubscription(sub);
    } catch {
      setError('Could not enable push notifications. Try again.');
    } finally {
      setPending(false);
    }
  };

  const onDisable = async () => {
    if (!subscription) return;
    setError(null);
    setPending(true);
    try {
      await unsubscribe.mutateAsync({ endpoint: subscription.endpoint });
      await subscription.unsubscribe();
      setSubscription(null);
    } catch {
      setError('Could not disable push notifications. Try again.');
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-col gap-2 border-t border-border pt-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-foreground">Push notifications</p>
          <p className="text-xs text-text-secondary">Get notified on this device even when the site isn’t open.</p>
        </div>
        {subscription ? (
          <Button type="button" variant="outline" size="sm" disabled={pending} onClick={onDisable} className="gap-1.5">
            <BellOff className="size-3.5" /> Disable
          </Button>
        ) : (
          <Button type="button" size="sm" disabled={pending} onClick={onEnable} className="gap-1.5 bg-gold text-gold-foreground hover:bg-gold/85">
            <Bell className="size-3.5" /> Enable
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-xs text-error">
          {error}
        </p>
      )}
    </div>
  );
}
