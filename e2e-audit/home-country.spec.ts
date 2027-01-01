import { expect, test } from '@playwright/test';
import { createUser, loginContext, sql, uniq, uniqMobile } from './helpers';

test('the home country and state are typed, and Admin marks who is not from Kerala', async ({ browser, request }) => {
  test.setTimeout(240_000);
  const admin = await createUser(request, 'homeadmin', 'admin');
  const ctx = await loginContext(browser, admin);
  const name = `Home Check ${uniq('x')}`;
  const page = await (await browser.newContext()).newPage();
  await page.goto('/adm-group-registration');
  await expect(page.locator('select')).toHaveCount(0);
  await expect(page.locator('#country')).toHaveValue('');
  await page.locator('#fullName').fill(name);
  await page.locator('#whatsapp').fill(`+971${uniqMobile().slice(1)}`);
  await page.locator('#area').fill('Musaffah');
  await page.locator('#country').fill('Pakistan');
  await page.locator('#state').fill('Punjab');
  await page.locator('#place').fill('Lahore');
  await page.locator('#profession').fill('Driver');
  await page.locator('#adm-consent').check();
  await page.getByRole('button', { name: 'Register and get your number' }).click();
  await expect(page.getByTestId('member-number')).toBeVisible({ timeout: 60_000 });
  const [row] = await sql`select home_country, home_state, kerala_location from adm_group_registrations where full_name = ${name}`;
  expect(row).toMatchObject({ home_country: 'Pakistan', home_state: 'Punjab', kerala_location: 'Lahore, Punjab, Pakistan' });

  const admins = await ctx.newPage();
  await admins.goto('/admin/adm-group-registrations');
  await expect(admins.getByText('Not from Kerala').first()).toBeVisible({ timeout: 60_000 });
  await ctx.close();
  await page.context().close();
});
