// Registration Phase 2.4 — shared profile-handle validation. Pure,
// framework-agnostic (no server-only imports), so the client can do
// instant format validation before ever calling checkHandleAvailability,
// and the server (claimHandle/checkHandleAvailability) validates the
// exact same way.
export const HANDLE_REGEX = /^[a-z0-9_]{3,20}$/;

// Every existing top-level route segment (app root's own directories,
// including (auth)'s children — route groups don't add a URL segment, so
// those are reserved too) plus a few generic reserved words. A claimed
// handle matching one of these would be permanently unreachable at
// /[handle] — Next.js always resolves a static route over a dynamic one
// at the same segment depth, so /profile would keep going to the real
// profile page, never to a member who'd claimed "profile" as a handle.
// Blocked at claim time rather than relying on that routing precedence
// alone, so a member never ends up with a dead link. See BLOCKERS.md.
export const RESERVED_HANDLES = new Set([
  'account', 'adm-group-registration', 'adm-llh-privilege-card', 'edit-registration', 'partners', 'admin', 'find-my-number', 'verify-member', 'privilege-cards', 'my-details', 'network',
  'api', 'business-directory', 'classifieds', 'complete-profile',
  'dashboard', 'directory', 'events', 'forgot-password', 'gallery',
  'jobs', 'login', 'news', 'profile', 'register', 'reset-password',
  'uploads', 'verify-email', 'verify-phone',
  'www', 'static', 'assets', 'public', 'null', 'undefined', 'root', 'me',
]);

export function isValidHandleFormat(handle: string): boolean {
  return HANDLE_REGEX.test(handle);
}

export function isReservedHandle(handle: string): boolean {
  return RESERVED_HANDLES.has(handle);
}

function slugifyHandlePart(part: string): string {
  return part.toLowerCase().replace(/[^a-z0-9]/g, '');
}

// Task 3's own example is "firstname-lastname" (with a hyphen) — but
// task 1's own regex (`^[a-z0-9_]{3,20}$`) has no hyphen in its
// character class, so a literal "firstname-lastname" would fail the
// very format it's meant to auto-satisfy. Joins with `_` instead — see
// BLOCKERS.md.
export function suggestHandleBase(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = slugifyHandlePart(parts[0] ?? 'member') || 'member';
  const last = parts[1] ? slugifyHandlePart(parts[1]) : '';
  const base = last ? `${first}_${last}` : first;
  return base.slice(0, 20);
}

export function suggestHandleFallback(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = slugifyHandlePart(parts[0] ?? 'member') || 'member';
  const suffix = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
  return `${first.slice(0, 20 - 1 - suffix.length)}_${suffix}`;
}
