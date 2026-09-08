import { NextResponse, type NextRequest } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/server/db';
import { user } from '@/server/db/schema';
import { verifyUnsubscribeToken } from '@/lib/unsubscribe-token';

// Registration Phase 8.5 task 4 — a plain GET route, not a tRPC
// mutation: this link is clicked straight out of an email client by a
// possibly signed-out recipient, and a GET request carrying a signed
// token is the standard shape every ESP's own unsubscribe link uses.
// Matches this app's existing precedent of a raw route handler for a
// direct-link flow rather than forcing everything through tRPC (the
// Classifieds/business video-upload routes are the same pattern for a
// different reason).
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token');
  const userId = token ? verifyUnsubscribeToken(token) : null;
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? request.nextUrl.origin;

  if (!userId) {
    return NextResponse.redirect(`${origin}/unsubscribe?status=invalid`);
  }

  const updated = await db.update(user).set({ emailNotifications: false, updatedAt: new Date() }).where(eq(user.id, userId)).returning({ id: user.id });

  return NextResponse.redirect(`${origin}/unsubscribe?status=${updated.length > 0 ? 'ok' : 'invalid'}`);
}
