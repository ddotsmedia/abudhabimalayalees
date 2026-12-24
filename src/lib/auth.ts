import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { emailOTP, phoneNumber, twoFactor, captcha } from 'better-auth/plugins';
import { createAuthMiddleware, APIError } from 'better-auth/api';
import { createHash } from 'node:crypto';
import { redis } from '@/lib/redis';
import { Resend } from 'resend';
import { eq } from 'drizzle-orm';
import { db } from '@/server/db';
import { user, session, account, verification, members, twoFactor as twoFactorTable } from '@/server/db/schema';
import { sendMessage, isWhatsAppConfigured } from '@/lib/whatsapp';
import { sendSms, isSmsConfigured } from '@/lib/sms';
import { checkConfigurableRateLimit, checkRateLimit, formatRetryAfter } from '@/lib/rate-limit';
import { isTrustedPhotoUrl } from '@/lib/upload-url';
import { getClientIp } from '@/lib/get-client-ip';
import { enqueueSignupCampaigns } from '@/server/jobs/email-campaigns';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

// Comma-separated, optional — for preview/staging hostnames that route to
// this same process alongside the production domain (e.g. a preview
// subdomain, an sslip.io host tied to the VPS's IP). Deliberately an env
// var, not hardcoded here: these are VPS-specific infrastructure details,
// not something the source code should know about. See BLOCKERS.md
// (pre-cutover follow-up) for why this exists — sign-in via those hosts
// started failing with 403 the moment trustedOrigins only listed the
// production domain, because Nginx still actively routes them here too.
const extraTrustedOrigins = (process.env.EXTRA_TRUSTED_ORIGINS ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

/** When email or SMS is not set up. The link or code itself is shown only on a developer's machine, never in the live log. */
function logUnsent(what: string, to: string, secret: string) {
  if (process.env.NODE_ENV === 'production') console.error(`[auth] ${what} not sent: no sending service is set up`);
  else console.log(`[auth] ${what} for ${to}: ${secret}`);
}

const LOGIN_WINDOW_SECONDS = 15 * 60;
const loginKeys = (email: string, ip: string) => {
  const who = createHash('sha256').update(email.trim().toLowerCase()).digest('hex').slice(0, 32);
  return { fromHere: `login:${who}:${ip}`, everywhere: `login:${who}` };
};

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: { user, session, account, verification, twoFactor: twoFactorTable },
  }),
  user: {
    additionalFields: {
      role: {
        type: ['member', 'admin'],
        input: false, // server-owned — never settable via signUp/updateUser
        defaultValue: 'member',
      },
      // Registration Phase 8.5 — plain app-level preference, not a Better
      // Auth plugin field, registered here anyway so it round-trips onto
      // `session.user` for free like every other additional field in this
      // app. `input: false` for the same reason as `role`: it should only
      // change via the dedicated unsubscribe link or
      // `profile.updateEmailNotifications`, never through a raw
      // signUp/updateUser payload.
      emailNotifications: {
        type: 'boolean',
        input: false,
        defaultValue: true,
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    // A new password signs out every other device.
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      if (resend) {
        await resend.emails.send({
          from: 'Abudhabi Malayalees <no-reply@abudhabimalayalees.com>',
          to: user.email,
          subject: 'Reset your password',
          html: `<p>Click the link below to reset your password:</p><p><a href="${url}">${url}</a></p>`,
        });
      } else {
        // Resend stub — no API key yet (see BLOCKERS.md). Log the reset
        // link so the forgot-password flow is still testable locally.
        logUnsent('Password reset', user.email, url);
      }
    },
  },
  // Google/LinkedIn/Apple OAuth — all three still stubs, no real API
  // credentials issued yet (see BLOCKERS.md #103). Wire the matching
  // *_CLIENT_ID/*_CLIENT_SECRET pair in .env once each console issues them.
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    },
    linkedin: {
      clientId: process.env.LINKEDIN_CLIENT_ID || '',
      clientSecret: process.env.LINKEDIN_CLIENT_SECRET || '',
    },
    apple: {
      clientId: process.env.APPLE_CLIENT_ID || '',
      clientSecret: process.env.APPLE_CLIENT_SECRET || '',
    },
  },
  // Avatar auto-sync (Registration Phase 1.1 task 5): a members row isn't
  // created until the self-service profile-completion form (Phase 2) runs,
  // so there's nothing to sync into on a bare signup. This hook covers the
  // one case Phase 1.1 actually asks for — an OAuth provider handing back a
  // profile photo — by upserting a minimal members row immediately so the
  // photo isn't lost between now and Phase 2. Email/password signups have
  // no `user.image`, so they fall through this untouched. See BLOCKERS.md #104.
  databaseHooks: {
    user: {
      // A photo address sent with a sign-up or account update is dropped unless it is a sign-in provider's photo.
      update: { before: async (data) => ({ data: { ...data, ...(data.image && !isTrustedPhotoUrl(data.image) ? { image: null } : {}) } }) },
      create: {
        before: async (newUser) => ({ data: { ...newUser, image: newUser.image && isTrustedPhotoUrl(newUser.image) ? newUser.image : null } }),
        after: async (createdUser) => {
          // Registration Phase 8.5 task 2 — unconditional, unlike the
          // avatar-sync block below: both email/password and OAuth
          // signups get the welcome + (delayed) incomplete-profile
          // reminder campaigns, task 2 doesn't scope this to one signup
          // method. See BLOCKERS.md.
          await enqueueSignupCampaigns(createdUser.id);

          if (!createdUser.image) return;
          await db
            .insert(members)
            .values({ userId: createdUser.id, name: createdUser.name, email: createdUser.email, photo: createdUser.image })
            .onConflictDoUpdate({
              target: members.userId,
              set: { photo: createdUser.image, updatedAt: new Date() },
            });
        },
      },
    },
    // Profile Enhancement Phase 1.5 — no hook fired on sign-in anywhere
    // in this app before this phase (`user.create.after` above only
    // fires on signup). Better Auth creates a real `session` row on
    // every sign-in, and also immediately after signup itself — which
    // correctly backdates a brand-new account's first `lastLoginAt` to
    // "now" rather than leaving it null until a separate second
    // sign-in. See BLOCKERS.md.
    session: {
      create: {
        after: async (createdSession) => {
          await db.update(user).set({ lastLoginAt: new Date() }).where(eq(user.id, createdSession.userId));
        },
      },
    },
  },
  // Registration Phase 1.2 — OTP email verification. Deliberately the
  // official `email-otp` plugin rather than a hand-rolled table + tRPC pair
  // (see BLOCKERS.md #106): it reuses the `verification` table already in
  // this schema (no migration needed), and its defaults already match the
  // brief exactly — 6-digit codes, a built-in 3/window-60s rate limit on
  // `/email-otp/send-verification-otp` — so only `expiresIn` (task wants 15
  // minutes, default is 5) needed overriding. `sendVerificationOnSignUp`
  // fires this automatically right after `signUp.email` (matcher checks
  // `path.startsWith('/sign-up')`), not after OAuth sign-ups, so
  // Google/LinkedIn/Apple accounts (Registration Phase 1.1) are untouched.
  plugins: [
    emailOTP({
      expiresIn: 15 * 60,
      sendVerificationOnSignUp: true,
      async sendVerificationOTP({ email, otp, type }) {
        if (type !== 'email-verification') return;
        if (resend) {
          await resend.emails.send({
            from: 'Abudhabi Malayalees <no-reply@abudhabimalayalees.com>',
            to: email,
            subject: 'Verify your email',
            html: `<p>Your verification code is:</p><p style="font-size:28px;font-weight:700;letter-spacing:0.25em">${otp}</p><p>This code expires in 15 minutes.</p>`,
          });
        } else {
          // Resend stub — no API key yet (see BLOCKERS.md). Log the code so
          // the verify-email flow is still testable locally.
          logUnsent('Email verification code', email, otp);
        }
      },
    }),
    // Registration Phase 1.3 — OTP phone verification. Same reasoning as
    // Phase 1.2 (BLOCKERS.md #107): the official `phone-number` plugin
    // stores its OTP in the existing `verification` table (no new table),
    // and only adds two additive `user` columns (`phoneNumber`,
    // `phoneNumberVerified`, declared in schema/auth.ts). WhatsApp
    // (Green API, preferred) falls back to Twilio SMS if WhatsApp isn't
    // configured or a send fails; if neither is configured, the code is
    // logged so the flow stays testable, matching the email/password-reset
    // and email-OTP stub pattern already used in this file.
    phoneNumber({
      expiresIn: 15 * 60,
      phoneNumberValidator: (phone) => /^\+971[0-9]{9}$/.test(phone),
      async sendOTP({ phoneNumber: to, code }) {
        const message = `Your Abudhabi Malayalees verification code is ${code}. It expires in 15 minutes.`;
        if (isWhatsAppConfigured() && (await sendMessage(to, message))) return;
        if (isSmsConfigured() && (await sendSms(to, message))) return;
        logUnsent('Phone verification code', to, code);
      },
    }),
    // Registration Phase 1.4 — MFA (TOTP + backup codes). Official
    // `two-factor` plugin rather than a hand-rolled `mfa_settings` table +
    // tRPC pair — same reasoning as Phases 1.2/1.3 (BLOCKERS.md #108):
    // `enable`/`getTotpUri`/`verifyTotp`/`generateBackupCodes`/`disable`/
    // `verifyBackupCode` already cover every task 3 procedure, its own
    // `secret`/`backupCodes` columns are symmetrically encrypted by
    // BETTER_AUTH_SECRET before they're ever written (task 2's "encrypted"
    // requirement, out of the box), `backupCodeOptions` defaults to
    // exactly 10 codes (task 3's "10 one-time codes"), and its own
    // `/sign-in/email` after-hook already implements task 5's login gate
    // (swaps a completed sign-in for a `twoFactorRedirect` challenge when
    // `user.twoFactorEnabled`) — nothing to build there either.
    // `allowPasswordless: true` so Registration Phase 1.1's OAuth-only
    // accounts (no password on file) can still enable/disable MFA; email/
    // password accounts still must confirm their password either way.
    // No `otpOptions` — task 1 mentions "SMS backup" but task 5's actual
    // login flow only ever checks TOTP or a backup code, so an SMS-as-2FA
    // channel would be unused surface area, not a real requirement.
    twoFactor({
      issuer: 'Abudhabi Malayalees',
      allowPasswordless: true,
    }),
    // Registration Phase 8.4 task 2 — official `captcha` plugin rather
    // than hand-verifying hCaptcha tokens inside a custom `/sign-up`
    // wrapper: same "reuse official plugin machinery" precedent as
    // Phases 1.2-1.4 (BLOCKERS.md #106-108). `endpoints` is narrowed to
    // just `/sign-up/email` — the plugin's own default also covers
    // `/sign-in/email` and `/request-password-reset`, but task 2 only
    // asks for registration forms, and gating sign-in behind a CAPTCHA
    // would be a real UX change this task never asked for. Omitted
    // entirely (not registered with an empty secret) when
    // `HCAPTCHA_SECRET` isn't set yet — task 3's own "user to provision
    // on hcaptcha.com" — so `/register` keeps working, CAPTCHA-free,
    // until a real key exists; see BLOCKERS.md.
    ...(process.env.HCAPTCHA_SECRET
      ? [
          captcha({
            provider: 'hcaptcha',
            secretKey: process.env.HCAPTCHA_SECRET,
            siteKey: process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY,
            endpoints: ['/sign-up/email'],
          }),
        ]
      : []),
  ],
  // Registration Phase 8.4 task 1 — "reuse src/lib/rate-limit.ts,"
  // applied to `/sign-up/email` specifically (not every auth path) via
  // Better Auth's own `hooks.before` integration point, the correct
  // place to intercept a request before its real handler runs, rather
  // than fighting the framework with a parallel custom route. Keyed by
  // IP (task 1's own "per IP"), same trusted-X-Real-IP reasoning
  // `createTRPCContext` already uses for every other IP-keyed limit in
  // this app.
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== '/sign-up/email' && ctx.path !== '/sign-in/email') return;
      const rawHeaders = ctx.request?.headers ?? ctx.headers;
      const headers = rawHeaders instanceof Headers ? rawHeaders : new Headers(rawHeaders as HeadersInit | undefined);
      const ip = getClientIp(headers);
      if (ctx.path === '/sign-in/email') {
        // Password guessing: 10 tries for one account from one place, 50 from everywhere. A correct password resets both.
        const keys = loginKeys(String(ctx.body?.email ?? ''), ip);
        const here = await checkRateLimit(keys.fromHere, 10, LOGIN_WINDOW_SECONDS);
        const all = here.allowed ? await checkRateLimit(keys.everywhere, 50, LOGIN_WINDOW_SECONDS) : here;
        if (!all.allowed) throw new APIError('TOO_MANY_REQUESTS', { message: `Too many wrong passwords. Try again in ${formatRetryAfter(all.retryAfterSeconds)}, or reset your password.` });
        return;
      }
      const { allowed, retryAfterSeconds } = await checkConfigurableRateLimit('register', `register:${ip}`, 3, 60 * 60);
      if (!allowed) {
        throw new APIError('TOO_MANY_REQUESTS', {
          message: `Too many registration attempts from this network. Try again in ${formatRetryAfter(retryAfterSeconds)}.`,
        });
      }
    }),
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== '/sign-in/email' || !ctx.context.returned || ctx.context.returned instanceof APIError) return;
      const rawHeaders = ctx.request?.headers ?? ctx.headers;
      const keys = loginKeys(String(ctx.body?.email ?? ''), getClientIp(new Headers(rawHeaders as HeadersInit | undefined)));
      await redis.del(keys.fromHere, keys.everywhere);
    }),
  },
  // Better Auth ships its own built-in rate limiter (enabled by default
  // in production) with a stricter, undocumented-in-config built-in
  // threshold for sensitive paths like `/sign-up/email` — confirmed live
  // during this phase's own verification: a 4th real signup request in
  // quick succession was blocked with Better Auth's own generic "Too
  // many requests" message, before the custom `hooks.before` above ever
  // ran (its own Redis counter had only reached 3, not 4). Task 1's own
  // "reuse src/lib/rate-limit.ts" means *this app's* limiter should be
  // the one actually enforcing — and showing its own specific retry-after
  // message — for this path, so Better Auth's built-in one is disabled
  // here specifically (not globally: sign-in/password-reset keep
  // whatever built-in protection they already had, untouched).
  rateLimit: {
    customRules: {
      '/sign-up/email': false,
      // Read-only session lookup, called by every page load (and by the whole page at once on shared
      // IPs: office/mobile NAT, or a proxy that hides the client IP). Limiting it caused 429s during normal
      // browsing and left the UI without a session. Auth-changing endpoints keep their limits.
      '/get-session': false,
    },
  },
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  // baseURL's own origin (production domain) plus any EXTRA_TRUSTED_ORIGINS
  // (preview/staging hosts still live-routed to this same process).
  trustedOrigins: [...(process.env.BETTER_AUTH_URL ? [process.env.BETTER_AUTH_URL] : []), ...extraTrustedOrigins],
});
