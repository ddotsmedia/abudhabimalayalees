// PWA & Rich Text Phase 3 — hand-rolled service worker, not a library.
//
// Real compatibility testing was done before writing this (see
// BLOCKERS.md): `next-pwa` hard-fails this app's Turbopack build
// ("This build is using Turbopack, with a `webpack` config and no
// `turbopack` config" — its whole mechanism is a webpack plugin hook
// Turbopack doesn't run). `@serwist/next` fails the exact same way and
// says so itself in its own console warning. `@serwist/turbopack`
// (the actively-developed, genuinely Turbopack-native successor)
// technically works, but its mechanism is a dynamically-recompiled-
// per-request Route Handler backed by esbuild (native or wasm) — real
// added runtime surface for what this task actually needs, which is
// basic cache-first/network-first app-shell caching. This app's own
// established philosophy already favors hand-rolling over a dependency
// when the lift is small (the canvas-based signature pad, the
// hand-rolled MOD-97 IBAN checksum) — a plain `public/sw.js` plus a
// small registration hook needs no library at all for this.
// v2 also clears v1 copies, which included admin lists (names and phone numbers).
const CACHE_VERSION = 'adm-v2';
const APP_SHELL_CACHE = `${CACHE_VERSION}-shell`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;

const APP_SHELL_URLS = ['/offline', '/manifest.json', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(APP_SHELL_CACHE).then((cache) => cache.addAll(APP_SHELL_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== APP_SHELL_CACHE && key !== RUNTIME_CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function isStaticAsset(url) {
  return (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname === '/logo.jpeg' ||
    /\.(?:png|jpg|jpeg|svg|webp|gif|ico|woff2?)$/i.test(url.pathname)
  );
}

// Never touch these: sign-in state, anything the admin panel loads (personal data must not stay on the device), and
// live streams. Saving a copy of a live stream keeps its connection open for good, which blocks later pages.
function isPrivateOrStream(request, url) {
  if (/^\/api\/(?:auth|admin)(?:\/|$)/.test(url.pathname)) return true;
  if ((request.headers.get('accept') || '').includes('text/event-stream')) return true;
  return request.referrer !== '' && /^\/admin(?:\/|$)/.test(new URL(request.referrer).pathname) && isApiOrTrpc(url);
}

function isApiOrTrpc(url) {
  return url.pathname.startsWith('/api/') || url.pathname.startsWith('/trpc') || url.pathname.includes('/api/trpc');
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return; // Never intercept mutations — tRPC POSTs must always hit the network.

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // Same-origin only — never proxy third-party requests (Mapbox, hCaptcha, etc.).

  if (isPrivateOrStream(request, url)) return;

  // Cache-first for the built static bundle + real image assets —
  // these are content-hashed or rarely change, so a stale-while-serving
  // hit is the whole point (task's own literal "cache-first for static
  // assets").
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, clone));
          }
          return response;
        });
      })
    );
    return;
  }

  // Network-first for API/tRPC calls (task's own literal "network-first
  // for API/tRPC calls") — always prefer live data; only fall back to
  // whatever was last cached if the network is genuinely unreachable
  // (offline), never on a normal 4xx/5xx (a real server error should
  // surface to the caller, not be silently masked by stale cached data).
  if (isApiOrTrpc(url)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Everything else is a page navigation — network-first, falling back
  // to the real offline page only when the network request itself
  // fails (genuinely offline), not on an ordinary 404/500 from the app.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match('/offline').then((cached) => cached || Response.error()))
    );
  }
});

// PWA & Rich Text Phase 3 — real Web Push receive handling. The
// payload shape matches `src/lib/push-notifications.ts`'s own
// `PushPayload` type ({ title, body, url }).
self.addEventListener('push', (event) => {
  if (!event.data) return;
  let payload;
  try {
    payload = event.data.json();
  } catch {
    payload = { title: 'Abu Dhabi Malayalees', body: event.data.text() };
  }
  const title = payload.title || 'Abu Dhabi Malayalees';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: payload.body || '',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      data: { url: payload.url || '/notifications' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/notifications';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(targetUrl) && 'focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    })
  );
});
