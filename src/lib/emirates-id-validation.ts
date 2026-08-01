// Business Registration Steps 5-7 — Step 5's "Emirates ID number (text,
// UAE format validation)." A dedicated file rather than folding into
// `src/lib/nap-validation.ts` — that file's own header comment scopes
// it specifically to phone-format validation shared by two routers; an
// Emirates ID is a different data shape (a national ID number, not a
// phone number), so this stays its own small file, same "dedicated
// validator" instruction as the task brief itself suggests. Format-only
// validation: a real Emirates ID has an internal check-digit algorithm
// the UAE federal authority has never published, so (unlike IBAN's
// public, standardized MOD-97 checksum — see iban-validation.ts) there
// is no honest checksum to implement here; this checks shape only
// (784-YYYY-NNNNNNN-N, 15 digits total), same "format check, not a
// registry lookup" posture as `uae-license-number.ts`'s own
// `isValidUaeLicenseNumberFormat`.
const EMIRATES_ID_REGEX = /^784-\d{4}-\d{7}-\d$/;

// Best-effort normalization of common ways a real person types an
// Emirates ID (no dashes, stray spaces) into the canonical
// "784-YYYY-NNNNNNN-N" shape, same "returns input unchanged if
// unrecognized" contract as `nap-validation.ts`'s own `formatUaePhone`.
export function formatEmiratesId(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '');
  if (digits.length !== 15 || !digits.startsWith('784')) return raw.trim();
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7, 14)}-${digits.slice(14)}`;
}

export function isValidEmiratesId(id: string): boolean {
  return EMIRATES_ID_REGEX.test(id);
}

// Display-only masking — "784-XXXX-XXXXXXX-N" style, keeping only the
// last digit (the same partial-reveal convention `bankAccountNumberLast4`
// uses elsewhere in this phase) visible alongside the fixed 784 prefix.
export function maskEmiratesId(id: string): string {
  if (!isValidEmiratesId(id)) return id;
  const parts = id.split('-');
  return `${parts[0]}-••••-•••••••-${parts[3]}`;
}
