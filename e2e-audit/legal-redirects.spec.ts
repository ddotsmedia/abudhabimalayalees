import { test, expect, request as pwRequest } from '@playwright/test';
import { BASE } from './helpers';

// R1: the old placeholder legal URLs permanently redirect to the real pages; the real pages render.
test.describe('legal-redirects', () => {
  for (const [from, to] of [['/privacy-policy', '/privacy'], ['/terms-of-service', '/terms']]) {
    test(`legal-redirects :: ${from} -> 308 ${to}`, async () => {
      const api = await pwRequest.newContext();
      const r = await api.get(BASE + from, { maxRedirects: 0 });
      expect(r.status()).toBe(308);
      expect(new URL(r.headers()['location'], BASE).pathname).toBe(to);
      const dest = await api.get(BASE + to);
      expect(dest.status()).toBe(200);
      expect(await dest.text()).not.toMatch(/placeholder policy pending legal review/i);
    });
  }
  test('legal-redirects :: /llh-registration -> 301 /adm-llh-privilege-card, pages keep no-store', async () => {
    const api = await pwRequest.newContext();
    const r = await api.get(BASE + '/llh-registration', { maxRedirects: 0 });
    expect(r.status()).toBe(301);
    expect(new URL(r.headers()['location'], BASE).pathname).toBe('/adm-llh-privilege-card');
    const home = await api.get(BASE + '/');
    expect(home.headers()['cache-control']).toBe('private, no-cache, no-store, max-age=0, must-revalidate');
  });
  test('legal-redirects :: sitemap lists neither old URL', async () => {
    const api = await pwRequest.newContext();
    for (const p of ['/sitemap.xml', '/sitemap_index.xml']) {
      const r = await api.get(BASE + p);
      if (r.status() === 200) expect(await r.text()).not.toMatch(/privacy-policy|terms-of-service/);
    }
  });
});
