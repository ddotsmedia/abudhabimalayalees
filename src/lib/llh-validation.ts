// Emirates ID: 784-YYYY-XXXXXXX-X (15 digits: 3 + 4 + 7 + 1), hyphens
// optional on entry. Confirmed against the official UAE Government
// Design System's Emirates ID input pattern
// (https://designsystem.gov.ae/docs/patterns/emirates-id-input), which
// shows the canonical example 784-1945-1234567-0 and states dashes
// aren't required from the user — accept digits-only or dashed input,
// always store in the canonical dashed form. See BLOCKERS.md.
export function normalizeEmiratesId(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 15 || !digits.startsWith('784')) return null;
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7, 14)}-${digits.slice(14)}`;
}

// UAE mobile numbers: prefixes 050/052/053/054/055/056/057/058 (all
// digits 0/2-8 after the leading 5), 7 digits following — 10 digits
// total locally, or +971 5X XXXXXXX (9 digits after the country code)
// internationally. Confirmed against TDRA-sourced prefix list and
// regex from https://www.sent.dm/en/resources/tools/ae (UAE Phone
// Number Format guide, includes /^\+9715[02-8]\d{7}$/ for the
// international form). See BLOCKERS.md.
export function normalizeUaeWhatsapp(raw: string): string | null {
  const compact = raw.replace(/[\s-]/g, '');
  const local = /^05[02-8]\d{7}$/;
  const intl = /^\+9715[02-8]\d{7}$/;
  if (intl.test(compact)) return compact;
  if (local.test(compact)) return `+971${compact.slice(1)}`;
  return null;
}
