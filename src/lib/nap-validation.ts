// SEO Phase 4.1 — NAP (Name/Address/Phone) consistency, local-SEO shared
// validation. Lives in `src/lib` (not inside a single router file) since
// both `businesses.ts` (registerBusiness/updateMyBusiness/adminUpdate)
// and `admin.ts` (getNapAudit) need the exact same phone-format
// definition — the same "shared logic lives in src/lib, routers import
// it" convention this codebase already uses for
// verification-level.ts/review-spam-detection.ts/badges.ts etc.,
// avoiding a cross-router import between businesses.ts and admin.ts.

// The real UAE E.164-style format the brief's own worked example
// (`+971XXXXXXXXX`) implies: a literal `+971` country code followed by
// digits only — no dashes/spaces/parentheses. UAE mobile numbers are
// `+971 5X XXX XXXX` (9 digits after the country code); landlines are
// `+971 X XXX XXXX` (8 digits, area-code dependent). A strict
// 9-digits-only reading of the brief's own example would wrongly reject
// every real UAE landline number, so `{8,9}` covers both without being
// so loose it accepts an obviously-wrong length.
export const NAP_PHONE_REGEX = /^\+971[0-9]{8,9}$/;

// Only ever call this when a phone value is actually present — an
// absent/undefined phone is not a format violation, it's just unset.
// Callers (registerBusiness/updateMyBusiness/adminUpdate zod schemas)
// only invoke this on a value the caller is actively setting/changing;
// they never re-validate a business's existing stored phone just
// because some OTHER field on the same row is being edited. This is
// what keeps the format enforcement backward-compatible with every
// real business's pre-existing (possibly non-conforming) phone data —
// see BLOCKERS.md.
export function isValidNapPhone(phone: string): boolean {
  return NAP_PHONE_REGEX.test(phone);
}

// Business Registration Steps 3-4 — "auto-formatting" for the phone
// input. Best-effort normalization of common ways a real person types a
// UAE number (a local "05X XXX XXXX," a "00971"-prefixed international
// dial-out, stray spaces/dashes) into the exact `+971XXXXXXXXX` shape
// `NAP_PHONE_REGEX` above already enforces — NOT a replacement for that
// regex, just a convenience pass run before it. Returns the input
// unchanged (not `null`/thrown) when it doesn't match any recognized
// shape, so a caller can always fall back to showing the raw value plus
// `isValidNapPhone`'s own error message.
export function formatUaePhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '');
  if (digits.startsWith('+971')) return digits;
  if (digits.startsWith('00971')) return `+${digits.slice(2)}`;
  if (digits.startsWith('971')) return `+${digits}`;
  if (digits.startsWith('0')) return `+971${digits.slice(1)}`;
  if (/^\d{8,9}$/.test(digits)) return `+971${digits}`;
  return raw.trim();
}
