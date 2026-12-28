// One phone number or email = one entry; names may repeat.
import { test, expect, request as pwRequest } from '@playwright/test';
import { createUser, loginContext, BASE, CAPTCHA_OK } from './helpers';

test('a second listing with the same number or email is refused, the same name is not', async ({ browser }) => {
  const stamp = String(Date.now()).slice(-7);
  const api = await pwRequest.newContext();
  const a = await loginContext(browser, await createUser(api, 'dup-a'));
  const b = await loginContext(browser, await createUser(api, 'dup-b'));
  const register = async (ctx: typeof a, phone: string, email: string) =>
    (
      await ctx.request.post(BASE + '/api/trpc/businesses.registerBusiness', {
        headers: { origin: BASE, 'x-forwarded-for': `10.77.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` },
        data: { json: { name: `Same Name ${stamp}`, category: 'other', area: 'Khalifa City', address: 'Street 1', phone, email, captchaToken: CAPTCHA_OK } },
      })
    ).status();
  expect(await register(a, `+97150${stamp}`, `one${stamp}@example.com`)).toBe(200);
  expect(await register(b, `+97150${stamp}`, `two${stamp}@example.com`)).toBe(409);
  expect(await register(b, `+97152${stamp}`, `ONE${stamp}@example.com`)).toBe(409);
  expect(await register(b, `+97154${stamp}`, `three${stamp}@example.com`)).toBe(200);
  await a.close();
  await b.close();
  await api.dispose();
});
