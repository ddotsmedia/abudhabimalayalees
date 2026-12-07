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
