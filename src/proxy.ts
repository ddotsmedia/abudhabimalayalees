import { NextResponse, type NextRequest } from 'next/server';
import { getSessionCookie } from 'better-auth/cookies';

// Must live in src/ next to app/: Next.js ignores this file at the repository root. (`proxy` is Next 16's name for middleware.)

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

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // UI preview switch: ?ui=v1|v2 sets a 7-day cookie, then redirects to the same URL without the param
  const ui = request.nextUrl.searchParams.get('ui');
  if (ui === 'v1' || ui === 'v2') {
    const clean = request.nextUrl.clone();
    clean.searchParams.delete('ui');
    const res = NextResponse.redirect(clean);
    res.cookies.set('ui_preview', ui, { maxAge: 60 * 60 * 24 * 7, path: '/', sameSite: 'lax', secure: true });
    return res;
  }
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
  matcher: ['/((?!api|_next/static|_next/image|.*\\..*).*)'],
};
