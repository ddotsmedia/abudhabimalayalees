import { test, expect } from '@playwright/test';
import { BASE, hasHorizontalOverflow } from './helpers';

test('phone: bottom bar and the list of all pages', async ({ page }) => {
  for (const width of [320, 390, 800]) {
    await page.setViewportSize({ width, height: 760 });
    await page.goto(BASE + '/associations', { waitUntil: 'domcontentloaded' });
    expect(await hasHorizontalOverflow(page), `${width}px`).toBe(false);
  }
  await page.setViewportSize({ width: 390, height: 760 });
  const all = page.getByRole('button', { name: 'All pages' });
  const dialog = page.getByRole('dialog', { name: 'All pages' });
  await expect(async () => {
    if (!(await dialog.isVisible())) await all.click();
    await expect(dialog).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 30_000 });
  await expect(dialog.getByRole('navigation', { name: 'All pages' }).getByRole('link')).toHaveCount(21);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(all).toBeFocused();
  await all.click();
  await dialog.getByRole('link', { name: 'Rooms for rent' }).click();
  await expect(page).toHaveURL(/\/rooms$/, { timeout: 30_000 });
  await expect(dialog).toHaveCount(0);

  // The end of the page is not hidden behind the bar.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const [footer, bar] = await page.evaluate(() => [document.querySelector('footer')!.getBoundingClientRect().bottom, document.querySelector('[data-bottom-bar]')!.getBoundingClientRect().top]);
  expect(footer).toBeLessThanOrEqual(bar + 1);
});

test('computer: the All pages panel', async ({ page }) => {
  for (const width of [1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(BASE + '/associations', { waitUntil: 'domcontentloaded' });
    expect(await hasHorizontalOverflow(page), `${width}px`).toBe(false);
  }
  await expect(page.locator('[data-bottom-bar]')).toBeHidden();
  const button = page.getByRole('button', { name: 'All pages' });
  const panel = page.getByRole('navigation', { name: 'All pages' });
  await expect(async () => {
    if (!(await panel.isVisible())) await button.click();
    await expect(panel).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 30_000 });
  await expect(panel.getByRole('link')).toHaveCount(21);
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await button.click();
  await page.mouse.click(5, 780);
  await expect(panel).toHaveCount(0);
  await button.click();
  await panel.getByRole('link', { name: 'Support partners' }).click();
  await expect(page).toHaveURL(/\/partners$/, { timeout: 30_000 });
  await expect(panel).toHaveCount(0);
});

test('phone: Businesses is one tap away on the home page and the bottom bar', async ({ page }) => {
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 760 });
    await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('navigation', { name: 'Quick links' }).getByRole('link', { name: 'Businesses' })).toBeInViewport();
    await expect(page.locator('[data-bottom-bar]').getByRole('link', { name: 'Businesses' })).toBeVisible();
    expect(await hasHorizontalOverflow(page), `${width}px`).toBe(false);
  }
});
