// Business Registration Steps 5-7 — Step 5's "IBAN (auto-validate)."
// Hand-rolled MOD-97 checksum (ISO 7064) rather than adding the `iban`/
// `ibantools` npm package — the algorithm is small, public, and well
// documented, same "hand-roll a small well-documented algorithm over a
// new dependency" posture this codebase already established for AES-256
// -GCM (`vault-encryption.ts`, Node's own `crypto` instead of
// crypto-js) and the signature `<canvas>` (instead of
// `signature_pad`/`react-signature-canvas`). See BLOCKERS.md #237.
//
// Real, standardized algorithm (works for any country's IBAN, not just
// UAE's): move the first 4 characters to the end, convert every letter
// to its 2-digit alphabet position (A=10 ... Z=35), then the whole
// string mod 97 must equal 1. JavaScript's `bigint` handles the
// resulting 30+ digit number natively — no manual big-number chunking
// needed.
export function isValidIban(rawIban: string): boolean {
  const iban = rawIban.replace(/\s+/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(iban)) return false;
  // UAE IBANs are always exactly 23 characters (AE + 2 check digits + 3
  // bank code + 16 account number) — the task's own worked domain. IBAN
  // length varies by country in general (15-34 chars); this app only
  // ever collects UAE bank details, so the narrower length check is a
  // real, useful validation here rather than a generic-IBAN library's
  // wider per-country length table this app has no other use for.
  if (iban.startsWith('AE') && iban.length !== 23) return false;
  if (iban.length < 15 || iban.length > 34) return false;

  const rearranged = iban.slice(4) + iban.slice(0, 4);
  const numeric = rearranged
    .split('')
    .map((ch) => (/[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch))
    .join('');

  return BigInt(numeric) % BigInt(97) === BigInt(1);
}

// Display-only masking, same "last-4 visible" convention as
// `maskEmiratesId`/`bankAccountNumberLast4`.
export function maskIban(iban: string): string {
  const cleaned = iban.replace(/\s+/g, '').toUpperCase();
  if (cleaned.length < 4) return cleaned;
  return `${cleaned.slice(0, 4)} •••• •••• ${cleaned.slice(-4)}`;
}
