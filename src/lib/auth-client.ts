import { createAuthClient } from 'better-auth/react';
import { emailOTPClient, phoneNumberClient, twoFactorClient } from 'better-auth/client/plugins';

// A slow or failed session lookup must never block the page: give up after 8s (useSession then resolves
// with no session, i.e. logged-out UI) instead of leaving `isPending` true forever.
const SESSION_TIMEOUT_MS = 8000;
const sessionFetch: typeof fetch = (input, init) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  if (!url.includes('/get-session') || typeof AbortSignal === 'undefined' || !('timeout' in AbortSignal)) return fetch(input, init);
  const t = AbortSignal.timeout(SESSION_TIMEOUT_MS);
  const signal = init?.signal ? AbortSignal.any([init.signal, t]) : t;
  return fetch(input, { ...init, signal });
};

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL,
  // One session lookup per page load, shared by every useSession() (the client store dedupes). Do not
  // re-fetch on every tab focus: it multiplied calls for users switching tabs.
  sessionOptions: { refetchOnWindowFocus: false },
  fetchOptions: { customFetchImpl: sessionFetch },
  plugins: [
    emailOTPClient(),
    phoneNumberClient(),
    // `onTwoFactorRedirect` (not `twoFactorPage`) — avoids a full page
    // reload. Fires on ANY sign-in call across the app the moment the
    // server swaps a completed sign-in for a 2FA challenge.
    twoFactorClient({
      onTwoFactorRedirect: () => {
        window.location.href = '/login/2fa';
      },
    }),
  ],
});
