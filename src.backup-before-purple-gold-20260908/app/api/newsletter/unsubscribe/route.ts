import { NextResponse, type NextRequest } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/server/db';
import { newsletterSubscribers } from '@/server/db/schema';
import { verifyUnsubscribeToken } from '@/lib/unsubscribe-token';

// Admin Panel Upgrade — same GET-with-signed-token shape as
// /api/unsubscribe (Registration Phase 8.5), reusing that route's own
// signUnsubscribeToken/verifyUnsubscribeToken helpers directly (they're
// id-agnostic — the "userId" they sign is just an opaque subject
// string, and a newsletter subscriber's own row id fits that contract
// without any change to the token helper). Kept as a separate route
// rather than reusing /api/unsubscribe itself since newsletter
// subscribers are a distinct table from `user` and this must not touch
// `user.emailNotifications`.
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token');
  const subscriberId = token ? verifyUnsubscribeToken(token) : null;
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? request.nextUrl.origin;

  if (!subscriberId) {
    return NextResponse.redirect(`${origin}/unsubscribe?status=invalid`);
  }

  const updated = await db
    .update(newsletterSubscribers)
    .set({ unsubscribedAt: new Date() })
    .where(eq(newsletterSubscribers.id, subscriberId))
    .returning({ id: newsletterSubscribers.id });

  return NextResponse.redirect(`${origin}/unsubscribe?status=${updated.length > 0 ? 'ok' : 'invalid'}`);
}
