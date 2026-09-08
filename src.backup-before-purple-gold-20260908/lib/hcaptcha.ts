// Registration Phase 8.4 task 2 — server-side hCaptcha verification for
// `businesses.registerBusiness`, a plain tRPC mutation Better Auth's own
// `captcha` plugin (wired in src/lib/auth.ts for `/sign-up/email`) has no
// way to reach, since that plugin only intercepts Better Auth's own API
// routes. This is the same `POST https://api.hcaptcha.com/siteverify`
// call that plugin makes internally, kept deliberately minimal (no new
// HTTP client dependency — plain `fetch`).
export function isCaptchaConfigured(): boolean {
  return !!process.env.HCAPTCHA_SECRET;
}

export async function verifyCaptcha(token: string, remoteIp?: string): Promise<boolean> {
  const secret = process.env.HCAPTCHA_SECRET;
  if (!secret) return true; // Task 3's own "user to provision" — inert, not a hard requirement, until a real secret exists.
  if (!token) return false;

  const body = new URLSearchParams({ secret, response: token });
  if (remoteIp) body.set('remoteip', remoteIp);

  try {
    const res = await fetch('https://api.hcaptcha.com/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    // A network/timeout failure against hCaptcha's own service fails
    // closed (rejects the submission) — the opposite posture from the
    // "unconfigured" case above, which is a deliberate default, not an
    // outage.
    return false;
  }
}
