import { test, expect } from '@playwright/test';
import { BASE, hasHorizontalOverflow } from './helpers';

test('the WhatsApp number is at the top of the public pages', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of ['/', '/adm-group-registration', '/adm-llh-privilege-card']) {
    await page.goto(BASE + path);
    const link = page.locator('header a[href="https://wa.me/971558984588"]');
    await expect(link).toHaveText('WhatsApp: +971 55 898 4588');
    expect((await link.boundingBox())!.y, path).toBeLessThan(10);
    expect(await hasHorizontalOverflow(page), path).toBe(false);
  }
});
