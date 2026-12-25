import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { BASE, hasHorizontalOverflow, unlabeledControls } from './helpers';

test('associations can be found, called, saved and shared', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(BASE + '/associations', { waitUntil: 'domcontentloaded' });
  const cards = page.getByTestId('association');
  await expect(cards).toHaveCount(6);
  expect(await hasHorizontalOverflow(page)).toBe(false);
  expect(await unlabeledControls(page)).toEqual([]);
  await expect(cards.first().locator('a[href="tel:+97126314455"]')).toBeVisible();

  // A click before the page is ready does nothing, so try until it is pressed.
  const library = page.getByRole('button', { name: 'Library' });
  await expect(async () => {
    if ((await library.getAttribute('aria-pressed')) !== 'true') await library.click();
    await expect(cards).toHaveCount(2, { timeout: 1500 });
  }).toPass({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Library' }).click();
  await page.getByRole('button', { name: 'Al Ain' }).click();
  await expect(cards).toHaveCount(1);
  await page.getByLabel('What are you looking for?').fill('no such thing');
  await expect(cards).toHaveCount(0);
  await page.getByRole('button', { name: 'Show all' }).click();
  await page.getByLabel('What are you looking for?').fill('സമാജം');
  await expect(cards).toHaveCount(1);

  const file = page.waitForEvent('download');
  await cards.getByRole('button', { name: 'Save contact' }).click();
  const text = fs.readFileSync((await (await file).path())!, 'utf8');
  expect(text).toContain('FN:Abu Dhabi Malayalee Samajam');
  expect(text).toContain('+97125537600');
});
