import { getSiteUrl } from '@/lib/sitemap';

// IndexNow (indexnow.org) tells Bing and other participating search engines that a public page is new or changed.
// Bing's index also feeds Copilot. The key is public by design: it is served at /999362e64b8337805632c72e7f951e37.txt to prove we own the site.
const KEY = '999362e64b8337805632c72e7f951e37';

/** Sends page addresses only. Does nothing outside the live website, and never throws. */
export async function submitToIndexNow(paths: string[]): Promise<{ sent: number; ok: boolean }> {
  const site = new URL(getSiteUrl());
  const urlList = [...new Set(paths)].slice(0, 10_000).map((p) => new URL(p, site).href);
  if (process.env.NODE_ENV !== 'production' || site.protocol !== 'https:' || site.hostname === 'localhost' || urlList.length === 0) return { sent: 0, ok: false };
  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: site.host, key: KEY, keyLocation: new URL(`/${KEY}.txt`, site).href, urlList }),
      signal: AbortSignal.timeout(5000),
    });
    return { sent: urlList.length, ok: res.ok };
  } catch (err) {
    console.error('IndexNow failed:', err instanceof Error ? err.message : 'unknown error');
    return { sent: urlList.length, ok: false };
  }
}
