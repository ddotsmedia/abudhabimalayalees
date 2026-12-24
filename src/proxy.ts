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

  // Old preview links (?ui=v1, ?ui=v2) go to the plain page: everyone sees the same design now
  if (request.nextUrl.searchParams.has('ui')) {
    const clean = request.nextUrl.clone();
    clean.searchParams.delete('ui');
    return NextResponse.redirect(clean);
  }
  // Copies of the site on test addresses must never compete with the real one in Google
  if (/^preview\.|\.sslip\.io(?::\d+)?$/.test(request.headers.get('host') ?? '')) {
    const res = NextResponse.next();
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    if (!matchesPrefix(pathname, PROTECTED_PREFIXES)) return res;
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
