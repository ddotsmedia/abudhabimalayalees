import { createAuthClient } from 'better-auth/react';
import { emailOTPClient, phoneNumberClient, twoFactorClient } from 'better-auth/client/plugins';

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL,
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
