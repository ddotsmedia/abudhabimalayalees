import { test, expect } from '@playwright/test';
import { BASE, hasHorizontalOverflow } from './helpers';

// The owner's two numbers are for calls only: nobody is sent to a WhatsApp chat with them.
test('the contact number is at the top of the public pages, and both numbers are for calls only', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of ['/', '/adm-group-registration', '/adm-llh-privilege-card', '/community', '/associations', '/contact', '/about']) {
    await page.goto(BASE + path);
    const link = page.locator('header a[href="tel:+971558984588"]');
    await expect(link).toHaveText('Call: +971 55 898 4588');
    expect((await link.boundingBox())!.y, path).toBeLessThan(10);
    expect(await hasHorizontalOverflow(page), path).toBe(false);
    expect(await page.content(), path).not.toMatch(/wa\.me\/971(558984588|509379212)/);
  }
  await page.goto(BASE + '/adm-llh-privilege-card');
  await expect(page.locator('main a[href="tel:+971509379212"]')).toBeVisible();
});
