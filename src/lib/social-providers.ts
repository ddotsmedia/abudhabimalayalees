export type SocialProvider = 'google' | 'linkedin' | 'apple';

/** Sign-in providers whose keys are set. A provider without keys always fails, so its button is not shown. */
export function configuredSocialProviders(env: Record<string, string | undefined> = process.env): SocialProvider[] {
  return (['google', 'linkedin', 'apple'] as const).filter((p) => env[`${p.toUpperCase()}_CLIENT_ID`]?.trim() && env[`${p.toUpperCase()}_CLIENT_SECRET`]?.trim());
}
