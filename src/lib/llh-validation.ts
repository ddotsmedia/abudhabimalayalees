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

// UAE mobile numbers, +971 format only: prefixes 050/052/053/054/055/
// 056/057/058 (all digits 0/2-8 after the leading 5), 9 digits total
// after the country code. Both +971 and local 05X input are accepted and
// returned in +971 form (owner decision, 2026-12-05, overriding the
// 2026-07-10 +971-only rule — see BLOCKERS.md). Regex confirmed against TDRA-sourced prefix list from
// https://www.sent.dm/en/resources/tools/ae (UAE Phone Number Format
// guide).
export function normalizeUaeWhatsapp(raw: string): string | null {
  const compact = raw.replace(/[\s-]/g, '');
  const intl = /^\+9715[02-8]\d{7}$/;
  if (intl.test(compact)) return compact;
  // Local 05X format accepted (owner decision): 05X XXX XXXX -> +9715X XXX XXXX.
  const local = /^05[02-8]\d{7}$/;
  return local.test(compact) ? `+971${compact.slice(1)}` : null;
}
