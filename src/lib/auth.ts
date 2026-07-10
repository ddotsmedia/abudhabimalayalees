import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { Resend } from 'resend';
import { db } from '@/server/db';
import { user, session, account, verification } from '@/server/db/schema';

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

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: { user, session, account, verification },
  }),
  user: {
    additionalFields: {
      role: {
        type: ['member', 'admin'],
        input: false, // server-owned — never settable via signUp/updateUser
        defaultValue: 'member',
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    sendResetPassword: async ({ user, url }) => {
      if (resend) {
        await resend.emails.send({
          from: 'Abu Dhabi Malayalees <no-reply@abudhabimalayalees.com>',
          to: user.email,
          subject: 'Reset your password',
          html: `<p>Click the link below to reset your password:</p><p><a href="${url}">${url}</a></p>`,
        });
      } else {
        // Resend stub — no API key yet (see BLOCKERS.md). Log the reset
        // link so the forgot-password flow is still testable locally.
        console.log(`[auth] Password reset requested for ${user.email}: ${url}`);
      }
    },
  },
  // Google OAuth stub — no API credentials yet. Wire GOOGLE_CLIENT_ID/SECRET
  // in .env once Google Cloud console credentials are issued.
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    },
  },
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  // baseURL's own origin (production domain) plus any EXTRA_TRUSTED_ORIGINS
  // (preview/staging hosts still live-routed to this same process).
  trustedOrigins: [...(process.env.BETTER_AUTH_URL ? [process.env.BETTER_AUTH_URL] : []), ...extraTrustedOrigins],
});
