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

/**
 * Keeps a WhatsApp box in the one format we store, +9715XXXXXXXX, while the person types.
 * 050…, 50…, 971…, 00971… and pasted numbers with spaces all turn into it.
 */
export function formatWhatsappInput(raw: string): string {
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  d = d.replace(/^(?:971)?0?5/, '9715');
  if (!d) return raw.trim().startsWith('+') ? '+' : '';
  // A lone 0 may be the start of 05… or 00971…, so it waits for the next digit.
  return d.startsWith('0') ? d.slice(0, 5) : `+${d.slice(0, 12)}`;
}
