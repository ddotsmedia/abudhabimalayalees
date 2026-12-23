export type SocialProvider = 'google' | 'linkedin' | 'apple';

/** Sign-in providers whose keys are set. A provider without keys always fails, so its button is not shown. */
export function configuredSocialProviders(env: Record<string, string | undefined> = process.env): SocialProvider[] {
  return (['google', 'linkedin', 'apple'] as const).filter((p) => env[`${p.toUpperCase()}_CLIENT_ID`]?.trim() && env[`${p.toUpperCase()}_CLIENT_SECRET`]?.trim());
}

/** Plain wording for the `?error=` code that comes back when a provider sign-in is refused. */
export function socialErrorMessage(code: string | null | undefined): string | null {
  if (!code) return null;
  if (code === 'account_not_linked') return 'You already have an account with this email. Please sign in with your email and password.';
  if (code === 'access_denied') return 'Sign-in was cancelled.';
  return 'That sign-in did not work. Please try again, or use your email and password.';
}
