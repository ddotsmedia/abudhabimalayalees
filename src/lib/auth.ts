import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { Resend } from 'resend';
import { db } from '@/server/db';
import { user, session, account, verification } from '@/server/db/schema';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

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
  // Derived from the same env var as baseURL, not a second hardcoded
  // domain string to keep in sync — set BETTER_AUTH_URL and both follow.
  // Needed for the abudhabimalayalees.com cutover (pre-cutover task):
  // without this, Better Auth only trusts baseURL's own origin by
  // default, which is fine pre-cutover but becomes the thing that has to
  // already be correct the moment Nginx starts proxying the real domain.
  trustedOrigins: process.env.BETTER_AUTH_URL ? [process.env.BETTER_AUTH_URL] : [],
});
