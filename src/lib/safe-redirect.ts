/** The page to open after sign-in. Only paths on this site are accepted; anything else goes home. */
export function safeRedirect(target: string | null | undefined): string {
  if (!target?.startsWith('/')) return '/';
  try {
    const base = 'https://site.invalid';
    const url = new URL(target, base);
    if (url.origin !== base || url.pathname.startsWith('//') || url.pathname.startsWith('/login')) return '/';
    return url.pathname + url.search + url.hash;
  } catch {
    return '/';
  }
}
