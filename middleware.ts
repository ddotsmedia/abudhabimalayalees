import { NextResponse, type NextRequest } from 'next/server';
import { getSessionCookie } from 'better-auth/cookies';

// Cookie-presence check only — deliberately NOT calling auth.api.getSession()
// here. Tried that (see BLOCKERS.md #17): Next's middleware bundler pulls in
// Better Auth's edge/kysely adapter build instead of our Drizzle/postgres.js
// setup, and every session lookup 500'd once a real session existed. This
// is an optimistic redirect for signed-out users; the real role check for
// /admin/* lives in src/app/admin/layout.tsx, a genuine Server Component
// where the normal Drizzle adapter works correctly.
const PROTECTED_PREFIXES = ['/dashboard', '/admin', '/jobs/new', '/classifieds/new', '/classifieds/bulk', '/profile', '/account', '/notifications', '/settings'];

function matchesPrefix(pathname: string, prefixes: string[]) {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!matchesPrefix(pathname, PROTECTED_PREFIXES)) return NextResponse.next();

  const sessionCookie = getSessionCookie(request);
  if (!sessionCookie) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/admin/:path*', '/jobs/new', '/classifieds/new', '/classifieds/bulk', '/profile/:path*', '/account/:path*', '/notifications', '/settings/:path*'],
};
