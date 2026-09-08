// X-Real-IP is set unconditionally by Nginx to $remote_addr (its own view
// of the TCP peer) on every vhost that proxies to this app — confirmed
// against every nginx config referencing port 3120, see BLOCKERS.md. That
// makes it safe to trust as-is, unlike X-Forwarded-For, which a client
// could prepend a fake entry onto. Falls back to the last (nginx-appended)
// X-Forwarded-For hop, then 'unknown', in case X-Real-IP is ever missing.
//
// Registration Phase 8.4 — extracted out of trpc.ts (its original home)
// so Better Auth's own request pipeline (src/lib/auth.ts's `hooks.before`,
// which needs the same trust reasoning for its own IP-keyed rate limit)
// can reuse the exact same logic instead of a second, potentially
// drifting copy.
export function getClientIp(headers?: Headers): string {
  const realIp = headers?.get('x-real-ip');
  if (realIp) return realIp.trim();
  const forwardedFor = headers?.get('x-forwarded-for');
  if (forwardedFor) {
    const hops = forwardedFor.split(',').map((hop) => hop.trim());
    return hops[hops.length - 1] || 'unknown';
  }
  return 'unknown';
}
